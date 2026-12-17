using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Threading.Tasks;
using eFramework.Core;
using eFramework.Data;
using Microsoft.Extensions.Configuration;
using SGUEES.Models;

namespace SGUEES.Repositories
{
	/// <summary>
	/// Acceso a datos de SC_MOVIMIENTO_PERSONAL / V_SC_MOVIMIENTO_PERSONAL.
	/// Lookups viven aquí para no modificar otros controladores.
	/// </summary>
	public class SC_MOVIMIENTO_PERSONALRepository
		: BaseRepository<SC_MOVIMIENTO_PERSONALTable>, ISC_MOVIMIENTO_PERSONALRepository
	{
		private const string _TableName = "SC_MOVIMIENTO_PERSONAL";
		private const string _SpUnidadesUsuario = "PRAL_DATA_SC_UNIDADES_USUARIO";
		private const string _SpDataListadoVisible = "PRAL_DATA_SC_MOVIMIENTO_PERSONAL";

		/// <summary>
		/// Unidad del solicitante: solo el puesto (persona → empleado → puesto).
		/// Si hay varios, gana la unidad activa más profunda. El recorrido N1/N2/N3
		/// lo calcula el procedimiento a partir de esa unidad, no de la jefatura.
		/// </summary>
		private const string _UnidadDocumentoSql = @"
SELECT TOP 1 EP.CORR_UNIDAD
FROM dbo.GEN_EMPLEADO_PUESTO AS EP
INNER JOIN dbo.GEN_EMPLEADO AS E
	ON E.CORR_EMPRESA = EP.CORR_EMPRESA AND E.CORR_EMPLEADO = EP.CORR_EMPLEADO
INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
	ON PU.CORR_PERSONA = E.CORR_PERSONA
INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS UN
	ON UN.CORR_EMPRESA = EP.CORR_EMPRESA AND UN.CORR_UNIDAD = EP.CORR_UNIDAD
WHERE EP.CORR_EMPRESA = @CORR_EMPRESA
  AND LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(@LOGIN_SISTEMA))
ORDER BY CASE WHEN UN.ACTIVO = 1 THEN 0 ELSE 1 END, UN.CORR_NIVEL DESC, EP.CORR_UNIDAD DESC";

		public SC_MOVIMIENTO_PERSONALRepository(IConfiguration config)
			: base(
				config.GetConnectionString("defaultConnection"),
				config.GetSection("DbProvider:defaultProvider").Value)
		{
		}

		private static object ToSqlDate(DateTime? fecha)
		{
			if (!fecha.HasValue || fecha.Value.Year < 1753)
			{
				return DBNull.Value;
			}

			return fecha.Value.Date;
		}

		private static object ToSqlDateTime(DateTime? fecha)
		{
			if (!fecha.HasValue || fecha.Value.Year < 1753)
			{
				return DBNull.Value;
			}

			return fecha.Value;
		}

		private static object ToDbInt(int? value)
		{
			return value.HasValue && value.Value > 0 ? value.Value : (object)DBNull.Value;
		}

		private static object ToDbDecimal(decimal? value)
		{
			return value.HasValue ? value.Value : (object)DBNull.Value;
		}

		private static object ToDbString(string value)
		{
			return string.IsNullOrWhiteSpace(value) ? (object)DBNull.Value : value.Trim();
		}

		public async Task<CResult> GetAllAsync(List<CParameter> xWhere)
		{
			var objResultado = new CResult();

			try
			{
				var reader = await objData.GetDataReader("V_" + _TableName, xWhere);
				var response = new List<SC_MOVIMIENTO_PERSONALView>()
					.FromDataReader(reader)
					.OrderByDescending(x => x.CORR_MOVIMIENTO_PERSONAL)
					.ToList();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = true;
				objResultado.RowsAffected = response.Count;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		/// <summary>
		/// Valida que solo el creador de la requisición, su jefe inmediato o
		/// un jefe activo de Gerencia General pueda ejecutar el movimiento.
		/// </summary>
		public async Task<bool> PuedeEjecutarConfirmacionRequisicionAsync(
			int corrEmpresa,
			int corrMovimiento,
			string login)
		{
			if (corrEmpresa <= 0 || corrMovimiento <= 0 || string.IsNullOrWhiteSpace(login))
			{
				return false;
			}

			var p = new List<CParameter>
			{
				new() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
				new() { ParameterName = "CORR_MOVIMIENTO_PERSONAL", Value = corrMovimiento, DbType = DbType.Int32 },
				new() { ParameterName = "LOGIN_SISTEMA", Value = login.Trim(), DbType = DbType.String },
			};

			var reader = await objData.GetDataReader(CommandType.Text, @"
SELECT TOP (1) 1 AS OK
FROM dbo.SC_MOVIMIENTO_REQUISICION AS MR
INNER JOIN dbo.SC_REQUISICION_PERSONAL AS R
	ON R.CORR_EMPRESA = MR.CORR_EMPRESA
   AND R.CORR_REQUISICION_PERSONAL = MR.CORR_REQUISICION_PERSONAL
INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	ON U.CORR_EMPRESA = R.CORR_EMPRESA
   AND U.CORR_UNIDAD = R.CORR_UNIDAD
WHERE MR.CORR_EMPRESA = @CORR_EMPRESA
  AND MR.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL
  AND (
		UPPER(LTRIM(RTRIM(ISNULL(R.USUARIO_CREA, N'')))) =
		UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
	 OR EXISTS (
		SELECT 1
		FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
		INNER JOIN dbo.GEN_EMPLEADO AS E
			ON E.CORR_EMPRESA = J.CORR_EMPRESA
		   AND E.CORR_EMPLEADO = J.CORR_EMPLEADO
		INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
			ON PU.CORR_PERSONA = E.CORR_PERSONA
		WHERE J.CORR_EMPRESA = R.CORR_EMPRESA
		  AND J.CORR_UNIDAD = R.CORR_UNIDAD
		  AND J.ACTIVO = 1
		  AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
		  AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
		  AND UPPER(LTRIM(RTRIM(PU.LOGIN_SISTEMA))) =
			  UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
	 )
	 OR EXISTS (
		SELECT 1
		FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
		INNER JOIN dbo.GEN_EMPLEADO AS E
			ON E.CORR_EMPRESA = J.CORR_EMPRESA
		   AND E.CORR_EMPLEADO = J.CORR_EMPLEADO
		INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
			ON PU.CORR_PERSONA = E.CORR_PERSONA
		WHERE J.CORR_EMPRESA = R.CORR_EMPRESA
		  AND J.CORR_UNIDAD = U.CORR_UNIDAD_PADRE
		  AND J.ACTIVO = 1
		  AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
		  AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
		  AND UPPER(LTRIM(RTRIM(PU.LOGIN_SISTEMA))) =
			  UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
	 )
	 OR EXISTS (
		SELECT 1
		FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS GG
		INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
			ON J.CORR_EMPRESA = GG.CORR_EMPRESA
		   AND J.CORR_UNIDAD = GG.CORR_UNIDAD
		INNER JOIN dbo.GEN_EMPLEADO AS E
			ON E.CORR_EMPRESA = J.CORR_EMPRESA
		   AND E.CORR_EMPLEADO = J.CORR_EMPLEADO
		INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
			ON PU.CORR_PERSONA = E.CORR_PERSONA
		WHERE GG.CORR_EMPRESA = R.CORR_EMPRESA
		  AND GG.ACTIVO = 1
		  AND (
				UPPER(LTRIM(RTRIM(ISNULL(GG.NOMBRE_UNIDAD, N'')))) LIKE N'%GERENCIA GENERAL%'
			 OR UPPER(LTRIM(RTRIM(ISNULL(GG.CODIGO_UNIDAD, N'')))) LIKE N'%GERENCIA GENERAL%'
		  )
		  AND J.ACTIVO = 1
		  AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
		  AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
		  AND UPPER(LTRIM(RTRIM(PU.LOGIN_SISTEMA))) =
			  UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
	 )
  );", p);

			var autorizado = reader.Read();
			reader.Close();
			objData.objConnection.Close();
			return autorizado;
		}

		/// <summary>
		/// Listado filtrado: creador / jefe TH / jefe no-TH (req o unidad actual si DIRECTO).
		/// Cómo: PRAL_DATA_SC_MOVIMIENTO_PERSONAL (@CORR_EMPRESA, @LOGIN_SISTEMA).
		/// </summary>
		public async Task<CResult> GetAllVisibleAsync(List<CParameter> xWhere)
		{
			var objResultado = new CResult();

			try
			{
				var reader = await objData.GetDataReader(
					CommandType.StoredProcedure,
					_SpDataListadoVisible,
					xWhere);
				var response = new List<SC_MOVIMIENTO_PERSONALView>()
					.FromDataReader(reader)
					.ToList();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = true;
				objResultado.RowsAffected = response.Count;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		public async Task<CResult> GetAsync(List<CParameter> xWhere)
		{
			var objResultado = new CResult();

			try
			{
				var reader = await objData.GetDataReader("V_" + _TableName, xWhere);
				var response = new List<SC_MOVIMIENTO_PERSONALView>().FromDataReader(reader).FirstOrDefault();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = true;
				objResultado.RowsAffected = response == null ? 0 : 1;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		public async Task<CResult> CreateAsync(SC_MOVIMIENTO_PERSONALTable Data, string vLOGIN_SISTEMA, string vESTACION)
		{
			var objResultado = new CResult();

			try
			{
				var p = BuildWriteParameters(Data, includeKeys: true, includeCreateAudit: true);
				var pWhere = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = DbType.Int32 },
				};

				var reader = await objData.Insert(_TableName, p, "CORR_MOVIMIENTO_PERSONAL", pWhere);
				var response = new List<SC_MOVIMIENTO_PERSONALView>().FromDataReader(reader).FirstOrDefault();

				objResultado.Data = response;
				objResultado.Result = response != null;
				objResultado.RowsAffected = response == null ? 0 : 1;
				objResultado.CodeHelper = response?.CORR_MOVIMIENTO_PERSONAL ?? 0;
				objResultado.ErrorCode = response == null ? -1 : 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		public async Task<CResult> UpdateAsync(SC_MOVIMIENTO_PERSONALTable Data, string vLOGIN_SISTEMA, string vESTACION)
		{
			var objResultado = new CResult();

			try
			{
				var p = BuildWriteParameters(Data, includeKeys: false, includeCreateAudit: false);
				var pWhere = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = DbType.Int32 },
					new() { ParameterName = "CORR_MOVIMIENTO_PERSONAL", Value = Data.CORR_MOVIMIENTO_PERSONAL, DbType = DbType.Int32 },
				};

				var reader = await objData.Update(_TableName, p, pWhere);
				var response = new List<SC_MOVIMIENTO_PERSONALView>().FromDataReader(reader).FirstOrDefault();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = response != null;
				objResultado.RowsAffected = response == null ? 0 : 1;
				objResultado.CodeHelper = Data.CORR_MOVIMIENTO_PERSONAL;
				objResultado.ErrorCode = response == null ? -1 : 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		public async Task<CResult> DeleteAsync(SC_MOVIMIENTO_PERSONALTable Data, string vLOGIN_SISTEMA, string vESTACION)
		{
			var objResultado = new CResult();

			try
			{
				var pWhere = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = DbType.Int32 },
					new() { ParameterName = "CORR_MOVIMIENTO_PERSONAL", Value = Data.CORR_MOVIMIENTO_PERSONAL, DbType = DbType.Int32 },
				};

				objResultado.RowsAffected = (int)await objData.Delete(_TableName, pWhere);
				objResultado.Data = null;
				objResultado.Result = true;
				objResultado.CodeHelper = Data.CORR_MOVIMIENTO_PERSONAL;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		/// <summary>
		/// Ejecuta PRAL_MTTO_SC_MOVIMIENTO_PERSONAL_AUTORIZA y relee la vista.
		/// </summary>
		public async Task<CResult> AutorizaAsync(SC_MOVIMIENTO_PERSONAL_AUTORIZAParam Data, string vLOGIN_SISTEMA)
		{
			var objResultado = new CResult();
			const string spName = "PRAL_MTTO_SC_MOVIMIENTO_PERSONAL_AUTORIZA";

			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "@CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = DbType.Int32 },
					new() { ParameterName = "@CORR_MOVIMIENTO_PERSONAL", Value = Data.CORR_MOVIMIENTO_PERSONAL, DbType = DbType.Int32 },
					new()
					{
						ParameterName = "@CORR_UNIDAD_DOCUMENTO",
						Value = Data.CORR_UNIDAD_DOCUMENTO.HasValue && Data.CORR_UNIDAD_DOCUMENTO.Value > 0
							? Data.CORR_UNIDAD_DOCUMENTO.Value
							: (object)DBNull.Value,
						DbType = DbType.Int32,
					},
					new() { ParameterName = "@OPERACION", Value = Data.OPERACION, DbType = DbType.Int32 },
					new()
					{
						ParameterName = "@CORR_ACCION",
						Value = Data.CORR_ACCION.HasValue && Data.CORR_ACCION.Value > 0
							? Data.CORR_ACCION.Value
							: (object)DBNull.Value,
						DbType = DbType.Int32,
					},
					new() { ParameterName = "@LOGIN_SISTEMA", Value = vLOGIN_SISTEMA ?? string.Empty, DbType = DbType.String },
					new() { ParameterName = "@OBSERVACION", Value = Data.OBSERVACION ?? string.Empty, DbType = DbType.String },
					new() { ParameterName = "@CORR_ESTADO", Value = 0, DbType = DbType.Int32, Direction = ParameterDirection.Output },
					new() { ParameterName = "@MENSAJE_ERROR", Value = string.Empty, DbType = DbType.String, Direction = ParameterDirection.Output, Size = 500 },
					new() { ParameterName = "@CORR_ACCION_USADA", Value = 0, DbType = DbType.Int32, Direction = ParameterDirection.Output },
					new() { ParameterName = "@CORR_PASO_ACTUAL", Value = 0, DbType = DbType.Int32, Direction = ParameterDirection.Output },
					new() { ParameterName = "@MODO", Value = string.Empty, DbType = DbType.String, Direction = ParameterDirection.Output, Size = 20 },
					new() { ParameterName = "@NOMBRE_ESTADO", Value = string.Empty, DbType = DbType.String, Direction = ParameterDirection.Output, Size = 100 },
					new() { ParameterName = "@ESTADO_MOVIMIENTO", Value = string.Empty, DbType = DbType.String, Direction = ParameterDirection.Output, Size = 2 },
				};

				await objData.ExecCmd(CommandType.StoredProcedure, spName, true, p);

				var mensajeError = objData.objCommand.Parameters["@MENSAJE_ERROR"].Value?.ToString();
				if (!string.IsNullOrWhiteSpace(mensajeError))
				{
					objResultado.Data = null;
					objResultado.Result = false;
					objResultado.RowsAffected = 0;
					objResultado.CodeHelper = Data.CORR_MOVIMIENTO_PERSONAL;
					objResultado.ErrorCode = -10;
					objResultado.ErrorMessage = mensajeError;
					objResultado.ErrorSource = "SC_MOVIMIENTO_PERSONAL.Autoriza";
					return objResultado;
				}

				var keyWhere = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = DbType.Int32 },
					new() { ParameterName = "CORR_MOVIMIENTO_PERSONAL", Value = Data.CORR_MOVIMIENTO_PERSONAL, DbType = DbType.Int32 },
				};

				var readerGet = await objData.GetDataReader("V_" + _TableName, keyWhere);
				var response = new List<SC_MOVIMIENTO_PERSONALView>().FromDataReader(readerGet).FirstOrDefault();
				readerGet.Close();

				objResultado.Data = response;
				objResultado.Result = response != null;
				objResultado.RowsAffected = response == null ? 0 : 1;
				objResultado.CodeHelper = Data.CORR_MOVIMIENTO_PERSONAL;
				objResultado.ErrorCode = response == null ? -1 : 0;
				objResultado.ErrorMessage = response == null
					? "La operación de flujo se ejecutó pero no se pudo releer el movimiento."
					: string.Empty;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		/// <summary>
		/// Marca CONFIRMADO=1 y guarda auditoría de confirmación; relee la vista.
		/// </summary>
		public async Task<CResult> ProcesarAsync(
			SC_MOVIMIENTO_PERSONALTable Data,
			string vLOGIN_SISTEMA,
			string vESTACION)
		{
			var objResultado = new CResult();
			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "FECHA_EFECTIVA", Value = ToSqlDate(Data.FECHA_EFECTIVA), DbType = DbType.Date },
					new() { ParameterName = "CONFIRMADO", Value = 1, DbType = DbType.Int32 },
					new() { ParameterName = "USUARIO_ACTU", Value = vLOGIN_SISTEMA ?? string.Empty, DbType = DbType.String },
					new() { ParameterName = "ESTACION_ACTU", Value = vESTACION ?? string.Empty, DbType = DbType.String },
					new() { ParameterName = "FECHA_ACTU", Value = ToSqlDateTime(DateTime.Now), DbType = DbType.DateTime },
				};
				var pWhere = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = DbType.Int32 },
					new() { ParameterName = "CORR_MOVIMIENTO_PERSONAL", Value = Data.CORR_MOVIMIENTO_PERSONAL, DbType = DbType.Int32 },
				};
				var reader = await objData.Update(_TableName, p, pWhere);
				var response = new List<SC_MOVIMIENTO_PERSONALView>().FromDataReader(reader).FirstOrDefault();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = response != null;
				objResultado.RowsAffected = response == null ? 0 : 1;
				objResultado.CodeHelper = Data.CORR_MOVIMIENTO_PERSONAL;
				objResultado.ErrorCode = response == null ? -1 : 0;
				objResultado.ErrorMessage = response == null
					? "El procesamiento se ejecutó pero no se pudo releer el movimiento."
					: string.Empty;
			}
			catch (Exception ex)
			{
				objResultado.ErrorCode = 1;
				objResultado.ErrorMessage = ex.Message;
				objResultado.Result = false;
			}
			return objResultado;
		}

		public async Task<CResult> ConfirmarAsync(
			SC_MOVIMIENTO_PERSONALTable Data,
			string vLOGIN_SISTEMA,
			string vESTACION)
		{
			var objResultado = new CResult();

			try
			{
				var p = new List<CParameter>
				{
					new()
					{
						ParameterName = "FECHA_EFECTIVA",
						Value = ToSqlDate(Data.FECHA_EFECTIVA),
						DbType = DbType.Date,
					},
					new()
					{
						ParameterName = "FECHA_INGRESO_PROPUESTA",
						Value = ToSqlDate(Data.FECHA_INGRESO_PROPUESTA),
						DbType = DbType.Date,
					},
					new() { ParameterName = "CONFIRMADO", Value = 2, DbType = DbType.Int32 },
					new()
					{
						ParameterName = "USUARIO_CONFIRMA",
						Value = Data.USUARIO_CONFIRMA ?? vLOGIN_SISTEMA ?? string.Empty,
						DbType = DbType.String,
					},
					new()
					{
						ParameterName = "FECHA_CONFIRMA",
						Value = ToSqlDateTime(Data.FECHA_CONFIRMA ?? DateTime.Now),
						DbType = DbType.DateTime,
					},
					new()
					{
						ParameterName = "USUARIO_ACTU",
						Value = Data.USUARIO_ACTU ?? vLOGIN_SISTEMA ?? string.Empty,
						DbType = DbType.String,
					},
					new()
					{
						ParameterName = "ESTACION_ACTU",
						Value = Data.ESTACION_ACTU ?? vESTACION ?? string.Empty,
						DbType = DbType.String,
					},
					new()
					{
						ParameterName = "FECHA_ACTU",
						Value = ToSqlDateTime(Data.FECHA_ACTU == default ? DateTime.Now : Data.FECHA_ACTU),
						DbType = DbType.DateTime,
					},
				};

				var pWhere = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = DbType.Int32 },
					new()
					{
						ParameterName = "CORR_MOVIMIENTO_PERSONAL",
						Value = Data.CORR_MOVIMIENTO_PERSONAL,
						DbType = DbType.Int32,
					},
				};

				var reader = await objData.Update(_TableName, p, pWhere);
				var response = new List<SC_MOVIMIENTO_PERSONALView>().FromDataReader(reader).FirstOrDefault();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = response != null;
				objResultado.RowsAffected = response == null ? 0 : 1;
				objResultado.CodeHelper = Data.CORR_MOVIMIENTO_PERSONAL;
				objResultado.ErrorCode = response == null ? -1 : 0;
				objResultado.ErrorMessage = response == null
					? "La confirmación se ejecutó pero no se pudo releer el movimiento."
					: string.Empty;

				if (response != null)
				{
					// Qué hace: Pasa el estado del expediente a 4 (Listo para crear usuario).
					// Cómo lo hace: Actualiza la columna CORR_ESTADO_EXPEDIENTE en dbo.SC_EXPEDIENTE_CANDIDATO.
					await ActualizarEstadoExpedientePorMovimientoAsync(
						Data.CORR_EMPRESA,
						Data.CORR_MOVIMIENTO_PERSONAL,
						4,
						vLOGIN_SISTEMA,
						vESTACION);
				}
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		public async Task RegistrarBitacoraDocumentoAsync(
			int corrEmpresa,
			int corrMovimiento,
			string login,
			string estacion,
			string estadoDestino,
			string comentario)
		{
			if (corrEmpresa <= 0 || corrMovimiento <= 0)
			{
				return;
			}

			var usuario = (login ?? string.Empty).Trim();
			if (usuario.Length > 50)
			{
				usuario = usuario.Substring(0, 50);
			}
			if (string.IsNullOrEmpty(usuario))
			{
				usuario = "SISTEMA";
			}

			var p = new List<CParameter>
			{
				new() { ParameterName = "@CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
				new() { ParameterName = "@CORR_MOVIMIENTO_PERSONAL", Value = corrMovimiento, DbType = DbType.Int32 },
				new() { ParameterName = "@LOGIN_SISTEMA", Value = usuario, DbType = DbType.String },
				new() { ParameterName = "@ESTADO_DESTINO", Value = estadoDestino ?? "Borrador", DbType = DbType.String },
				new() { ParameterName = "@COMENTARIO", Value = comentario ?? string.Empty, DbType = DbType.String },
				new() { ParameterName = "@ESTACION_CREA", Value = (object)estacion ?? DBNull.Value, DbType = DbType.String },
			};

			await objData.ExecCmd(CommandType.Text, @"
INSERT INTO dbo.SC_MOVIMIENTO_PERSONAL_BITACORA
(
	CORR_EMPRESA,
	CORR_MOVIMIENTO_PERSONAL,
	LOGIN_SISTEMA,
	ESTADO_DESTINO,
	COMENTARIO,
	FECHA_ACCION,
	USUARIO_CREA,
	ESTACION_CREA,
	FECHA_CREA
)
VALUES
(
	@CORR_EMPRESA,
	@CORR_MOVIMIENTO_PERSONAL,
	@LOGIN_SISTEMA,
	@ESTADO_DESTINO,
	@COMENTARIO,
	GETDATE(),
	@LOGIN_SISTEMA,
	@ESTACION_CREA,
	GETDATE()
)", true, p);
		}

		public async Task<CResult> GetAllAsyncBitacora(List<CParameter> xWhere)
		{
			var objResultado = new CResult();

			try
			{
				// Qué hace: Filtra empleados activos según la jerarquía de unidades del organigrama.
				// Cómo lo hace: Si el usuario pertenece a Talento Humano (o sus hijas) ve todos; si no, solo los de su unidad o hijas.
				var reader = await objData.GetDataReader(CommandType.Text, @"
;WITH THRaices AS (
	SELECT U.CORR_EMPRESA, U.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = @CORR_EMPRESA
	  AND U.ACTIVO = CONVERT(BIT, 1)
	  AND (
			LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'1010101'
		 OR U.NOMBRE_UNIDAD LIKE N'%Departamento de Talento Humano%'
	  )
),
THAmbito AS (
	SELECT CORR_EMPRESA, CORR_UNIDAD
	FROM THRaices
	UNION ALL
	SELECT H.CORR_EMPRESA, H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN THAmbito AS P
		ON P.CORR_EMPRESA = H.CORR_EMPRESA
	   AND P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
),
UsuarioUnidades AS (
	SELECT DISTINCT EP_U.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	OUTER APPLY (
		SELECT TOP (1) EP0.CORR_UNIDAD
		FROM dbo.GEN_EMPLEADO_PUESTO AS EP0
		WHERE EP0.CORR_EMPRESA = E_U.CORR_EMPRESA
		  AND EP0.CORR_EMPLEADO = E_U.CORR_EMPLEADO
		ORDER BY EP0.FECHA_INGRESO DESC, EP0.FECHA_CREA DESC, EP0.CORR_PUESTO DESC
	) AS EP_U
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
	  AND EP_U.CORR_UNIDAD IS NOT NULL
	UNION
	SELECT DISTINCT JU.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		ON JU.CORR_EMPRESA = E_U.CORR_EMPRESA
	   AND JU.CORR_EMPLEADO = E_U.CORR_EMPLEADO
	   AND JU.ACTIVO = CONVERT(BIT, 1)
	   AND (JU.FECHA_FIN IS NULL OR JU.FECHA_FIN >= CAST(GETDATE() AS DATE))
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
),
UsuarioAmbito AS (
	SELECT CORR_UNIDAD FROM UsuarioUnidades
	UNION ALL
	SELECT H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN UsuarioAmbito AS P
		ON P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
)
SELECT
	CORR_EMPRESA,
	CORR_MOVIMIENTO_PERSONAL,
	LOGIN_SISTEMA,
	ESTADO_DESTINO,
	COMENTARIO,
	FECHA_ACCION
FROM (
	SELECT
		FB.CORR_EMPRESA,
		FB.CORR_DOCUMENTO AS CORR_MOVIMIENTO_PERSONAL,
		FB.LOGIN_SISTEMA,
		CAST(FB.ESTADO_DESTINO AS NVARCHAR(50)) AS ESTADO_DESTINO,
		CAST(FB.COMENTARIO AS NVARCHAR(MAX)) AS COMENTARIO,
		FB.FECHA_ACCION
	FROM dbo.V_SEG_FLUJO_BITACORA_FIRMAS AS FB
	WHERE FB.CORR_TIPO_DOCUMENTO = @CORR_TIPO_DOCUMENTO
	  AND FB.CORR_DOCUMENTO = @CORR_DOCUMENTO
	UNION ALL
	SELECT
		B.CORR_EMPRESA,
		B.CORR_MOVIMIENTO_PERSONAL,
		B.LOGIN_SISTEMA,
		B.ESTADO_DESTINO,
		B.COMENTARIO,
		B.FECHA_ACCION
	FROM dbo.SC_MOVIMIENTO_PERSONAL_BITACORA AS B
	WHERE B.CORR_EMPRESA = @CORR_EMPRESA
	  AND B.CORR_MOVIMIENTO_PERSONAL = @CORR_DOCUMENTO
) AS BITACORA
ORDER BY FECHA_ACCION, CORR_MOVIMIENTO_PERSONAL", xWhere);

				var response = new List<SC_MOVIMIENTO_PERSONAL_BITACORAView>().FromDataReader(reader).ToList();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = true;
				objResultado.RowsAffected = response.Count;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		/// <summary>Unidades efectivas del usuario (puesto + jefe + configuradas).</summary>
		public async Task<CResult> GetUnidadesUsuarioAsync(List<CParameter> xWhere)
		{
			var objResultado = new CResult();

			try
			{
				var corrEmpresa = xWhere?
					.FirstOrDefault(p => string.Equals(p.ParameterName, "CORR_EMPRESA", StringComparison.OrdinalIgnoreCase))
					?.Value;
				var login = xWhere?
					.FirstOrDefault(p => string.Equals(p.ParameterName, "LOGIN_SISTEMA", StringComparison.OrdinalIgnoreCase))
					?.Value?.ToString() ?? string.Empty;

				var esJefeTh = await EsJefeTalentoHumanoAsync(Convert.ToInt32(corrEmpresa ?? 0), login);
				var response = new List<SC_MOVIMIENTO_LOOKUP_UNIDADView>();

				if (esJefeTh)
				{
					var pTodas = new List<CParameter>
					{
						new() { ParameterName = "CORR_EMPRESA", Value = Convert.ToInt32(corrEmpresa ?? 0), DbType = DbType.Int32 },
					};
					var readerTodas = await objData.GetDataReader(CommandType.Text, @"
SELECT
	U.CORR_EMPRESA,
	U.CORR_UNIDAD,
	U.CODIGO_UNIDAD,
	U.NOMBRE_UNIDAD
FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
WHERE U.CORR_EMPRESA = @CORR_EMPRESA
  AND U.ACTIVO = CONVERT(BIT, 1)
ORDER BY U.CODIGO_UNIDAD, U.NOMBRE_UNIDAD", pTodas);
					response = new List<SC_MOVIMIENTO_LOOKUP_UNIDADView>()
						.FromDataReader(readerTodas)
						.ToList();
					readerTodas.Close();
				}
				else
				{
					var reader = await objData.GetDataReader(CommandType.StoredProcedure, _SpUnidadesUsuario, xWhere);
					response = new List<SC_MOVIMIENTO_LOOKUP_UNIDADView>()
						.FromDataReader(reader)
						.OrderBy(x => x.NOMBRE_UNIDAD)
						.ToList();
					reader.Close();
				}

				/* Enriquece DISPLAY_UNIDAD + GERENCIA_DISPLAY desde organigrama. */
				await EnrichUnidadesDisplayAsync(response, xWhere);

				objResultado.Data = response;
				objResultado.Result = true;
				objResultado.RowsAffected = response.Count;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		private async Task<bool> EsJefeTalentoHumanoAsync(int corrEmpresa, string login)
		{
			if (corrEmpresa <= 0 || string.IsNullOrWhiteSpace(login))
			{
				return false;
			}

			var p = new List<CParameter>
			{
				new() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
				new() { ParameterName = "LOGIN_SISTEMA", Value = login.Trim(), DbType = DbType.String },
			};

			var reader = await objData.GetDataReader(CommandType.Text, @"
;WITH THRaices AS (
	SELECT U.CORR_EMPRESA, U.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = @CORR_EMPRESA
	  AND U.ACTIVO = CONVERT(BIT, 1)
	  AND (
			LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'1010101'
		 OR U.NOMBRE_UNIDAD LIKE N'%Departamento de Talento Humano%'
	  )
),
THAmbito AS (
	SELECT CORR_EMPRESA, CORR_UNIDAD
	FROM THRaices
	UNION ALL
	SELECT H.CORR_EMPRESA, H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN THAmbito AS P
		ON P.CORR_EMPRESA = H.CORR_EMPRESA
	   AND P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
)
SELECT CAST(CASE WHEN EXISTS (
	SELECT 1
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E
		ON E.CORR_PERSONA = PU.CORR_PERSONA
	   AND E.CORR_EMPRESA = @CORR_EMPRESA
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		ON JU.CORR_EMPRESA = E.CORR_EMPRESA
	   AND JU.CORR_EMPLEADO = E.CORR_EMPLEADO
	   AND JU.ACTIVO = CONVERT(BIT, 1)
	INNER JOIN THAmbito AS TH
		ON TH.CORR_EMPRESA = JU.CORR_EMPRESA
	   AND TH.CORR_UNIDAD = JU.CORR_UNIDAD
	WHERE PU.LOGIN_SISTEMA = @LOGIN_SISTEMA
) THEN 1 ELSE 0 END AS BIT)", p);

			var esJefeTh = false;
			if (await reader.ReadAsync())
			{
				esJefeTh = reader.GetBoolean(0);
			}
			reader.Close();
			return esJefeTh;
		}

		private async Task EnrichUnidadesDisplayAsync(
			List<SC_MOVIMIENTO_LOOKUP_UNIDADView> unidades,
			List<CParameter> xWhere)
		{
			if (unidades == null || unidades.Count == 0)
			{
				return;
			}

			var corrEmpresa = xWhere?
				.FirstOrDefault(p => string.Equals(p.ParameterName, "CORR_EMPRESA", StringComparison.OrdinalIgnoreCase))
				?.Value;

			var pOrg = new List<CParameter>
			{
				new()
				{
					ParameterName = "CORR_EMPRESA",
					Value = corrEmpresa ?? 0,
					DbType = DbType.Int32,
				},
			};

			var readerOrg = await objData.GetDataReader(CommandType.Text, @"
SELECT
	CORR_UNIDAD,
	CODIGO_UNIDAD,
	NOMBRE_UNIDAD,
	CORR_UNIDAD_PADRE
FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES
WHERE CORR_EMPRESA = @CORR_EMPRESA", pOrg);

			var orgRows = new List<(int Corr, string Codigo, string Nombre, int? Padre)>();
			while (readerOrg.Read())
			{
				orgRows.Add((
					readerOrg.GetInt32(0),
					readerOrg.IsDBNull(1) ? string.Empty : readerOrg.GetString(1),
					readerOrg.IsDBNull(2) ? string.Empty : readerOrg.GetString(2),
					readerOrg.IsDBNull(3) ? (int?)null : readerOrg.GetInt32(3)));
			}
			readerOrg.Close();

			var byCorr = orgRows.ToDictionary(x => x.Corr);

			foreach (var u in unidades)
			{
				if (byCorr.TryGetValue(u.CORR_UNIDAD, out var row))
				{
					u.CODIGO_UNIDAD = string.IsNullOrWhiteSpace(u.CODIGO_UNIDAD) ? row.Codigo : u.CODIGO_UNIDAD;
					u.NOMBRE_UNIDAD = string.IsNullOrWhiteSpace(u.NOMBRE_UNIDAD) ? row.Nombre : u.NOMBRE_UNIDAD;
					u.CORR_UNIDAD_PADRE = row.Padre;
				}

				var codigo = (u.CODIGO_UNIDAD ?? string.Empty).Trim();
				var nombre = (u.NOMBRE_UNIDAD ?? string.Empty).Trim();
				u.DISPLAY_UNIDAD = string.IsNullOrWhiteSpace(codigo)
					? nombre
					: $"{codigo} - {nombre}";

				if (u.CORR_UNIDAD_PADRE.HasValue
					&& u.CORR_UNIDAD_PADRE.Value > 0
					&& byCorr.TryGetValue(u.CORR_UNIDAD_PADRE.Value, out var padre))
				{
					var pc = (padre.Codigo ?? string.Empty).Trim();
					var pn = (padre.Nombre ?? string.Empty).Trim();
					u.GERENCIA_DISPLAY = string.IsNullOrWhiteSpace(pc) ? pn : $"{pc} - {pn}";
				}
				else
				{
					u.GERENCIA_DISPLAY = string.Empty;
				}
			}
		}

		/// <summary>
		/// Empleados activos con puesto vigente, gerencia (padre) y documento
		/// (DUI nacional / CDR extranjero / pasaporte / vacío).
		/// </summary>
		public async Task<CResult> GetEmpleadosAsync(List<CParameter> xWhere)
		{
			var objResultado = new CResult();

			try
			{
				// Qué hace: Filtra empleados activos según la jerarquía de unidades del organigrama.
				// Cómo lo hace: Si el usuario pertenece a Talento Humano (o sus hijas) ve todos; si no, solo los de su unidad o hijas.
				var reader = await objData.GetDataReader(CommandType.Text, @"
;WITH THRaices AS (
	SELECT U.CORR_EMPRESA, U.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = @CORR_EMPRESA
	  AND U.ACTIVO = CONVERT(BIT, 1)
	  AND (
			LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'1010101'
		 OR U.NOMBRE_UNIDAD LIKE N'%Departamento de Talento Humano%'
	  )
),
THAmbito AS (
	SELECT CORR_EMPRESA, CORR_UNIDAD
	FROM THRaices
	UNION ALL
	SELECT H.CORR_EMPRESA, H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN THAmbito AS P
		ON P.CORR_EMPRESA = H.CORR_EMPRESA
	   AND P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
),
UsuarioUnidades AS (
	SELECT DISTINCT EP_U.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	OUTER APPLY (
		SELECT TOP (1) EP0.CORR_UNIDAD
		FROM dbo.GEN_EMPLEADO_PUESTO AS EP0
		WHERE EP0.CORR_EMPRESA = E_U.CORR_EMPRESA
		  AND EP0.CORR_EMPLEADO = E_U.CORR_EMPLEADO
		ORDER BY EP0.FECHA_INGRESO DESC, EP0.FECHA_CREA DESC, EP0.CORR_PUESTO DESC
	) AS EP_U
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
	  AND EP_U.CORR_UNIDAD IS NOT NULL
	UNION
	SELECT DISTINCT JU.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		ON JU.CORR_EMPRESA = E_U.CORR_EMPRESA
	   AND JU.CORR_EMPLEADO = E_U.CORR_EMPLEADO
	   AND JU.ACTIVO = CONVERT(BIT, 1)
	   AND (JU.FECHA_FIN IS NULL OR JU.FECHA_FIN >= CAST(GETDATE() AS DATE))
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
),
UsuarioAmbito AS (
	SELECT CORR_UNIDAD FROM UsuarioUnidades
	UNION ALL
	SELECT H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN UsuarioAmbito AS P
		ON P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
)
SELECT
	E.CORR_EMPRESA,
	E.CORR_EMPLEADO,
	CAST(ISNULL(E.CODIGO_EMPLEADO, N'') AS VARCHAR(10)) AS CODIGO_EMPLEADO,
	CAST(ISNULL(PN.NOMBRE_COMPLETO, N'') AS NVARCHAR(250)) AS NOMBRE_COMPLETO,
	CAST(ISNULL(PN.ES_EXTRANJERO, 0) AS BIT) AS ES_EXTRANJERO,
	CAST(ISNULL(DOC.VALOR_DOCUMENTO, N'') AS NVARCHAR(50)) AS NUMERO_ID,
	CAST(ISNULL(PADRE.DISPLAY_UNIDAD, N'') AS NVARCHAR(200)) AS GERENCIA_ACTUAL,
	EP.CORR_UNIDAD AS CORR_UNIDAD_ACTUAL,
	CAST(ISNULL(UNI.DISPLAY_UNIDAD, N'') AS NVARCHAR(150)) AS NOMBRE_UNIDAD_ACTUAL,
	EP.CORR_PUESTO AS CORR_PUESTO_ACTUAL,
	CAST(ISNULL(PP.NOMBRE_PUESTO, N'') AS NVARCHAR(200)) AS NOMBRE_PUESTO_ACTUAL,
	EP.SUELDO AS SALARIO_ACTUAL,
	EP.CORR_TIPO_MODALIDAD AS CORR_TIPO_MODALIDAD_ACTUAL,
	CAST(ISNULL(TM.MODALIDAD_NOMBRE, N'') AS NVARCHAR(100)) AS NOMBRE_MODALIDAD_ACTUAL,
	CAST(ISNULL(EP.HORARIO_LABORAL, N'') AS NVARCHAR(250)) AS HORARIO_ACTUAL
FROM dbo.GEN_EMPLEADO AS E
INNER JOIN dbo.GEN_PERSONA_NATURAL AS PN
	ON PN.CORR_PERSONA = E.CORR_PERSONA
OUTER APPLY
(
	SELECT TOP (1)
		EP0.CORR_UNIDAD,
		EP0.CORR_PUESTO,
		EP0.SUELDO,
		EP0.HORARIO_LABORAL,
		EP0.CORR_TIPO_MODALIDAD
	FROM dbo.GEN_EMPLEADO_PUESTO AS EP0
	WHERE EP0.CORR_EMPRESA = E.CORR_EMPRESA
	  AND EP0.CORR_EMPLEADO = E.CORR_EMPLEADO
	ORDER BY
		EP0.FECHA_INGRESO DESC,
		EP0.FECHA_CREA DESC,
		EP0.CORR_PUESTO DESC
) AS EP
OUTER APPLY
(
	SELECT TOP (1) X.VALOR_DOCUMENTO
	FROM
	(
		SELECT
			D.VALOR_DOCUMENTO,
			CASE
				WHEN ISNULL(PN.ES_EXTRANJERO, 0) = 0 AND D.CORR_TIPO_DOCUMENTO_IDENTIDAD = 1 THEN 1
				WHEN ISNULL(PN.ES_EXTRANJERO, 0) = 1 AND D.CORR_TIPO_DOCUMENTO_IDENTIDAD = 8 THEN 1
				WHEN D.CORR_TIPO_DOCUMENTO_IDENTIDAD = 9 THEN 2
				ELSE 9
			END AS ORD_DOC
		FROM dbo.GEN_PERSONA_TIPO_DOCUMENTO_IDENTIDAD AS D
		WHERE D.CORR_EMPRESA = E.CORR_EMPRESA
		  AND D.CORR_PERSONA = E.CORR_PERSONA
		  AND NULLIF(LTRIM(RTRIM(D.VALOR_DOCUMENTO)), N'') IS NOT NULL
	) AS X
	ORDER BY X.ORD_DOC, X.VALOR_DOCUMENTO
) AS DOC
OUTER APPLY
(
	SELECT
		U.CORR_UNIDAD_PADRE,
		CAST(U.CODIGO_UNIDAD + N' - ' + U.NOMBRE_UNIDAD AS NVARCHAR(150)) AS DISPLAY_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = E.CORR_EMPRESA
	  AND U.CORR_UNIDAD = EP.CORR_UNIDAD
) AS UNI
OUTER APPLY
(
	SELECT
		CAST(P.CODIGO_UNIDAD + N' - ' + P.NOMBRE_UNIDAD AS NVARCHAR(200)) AS DISPLAY_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS P
	WHERE P.CORR_EMPRESA = E.CORR_EMPRESA
	  AND P.CORR_UNIDAD = UNI.CORR_UNIDAD_PADRE
) AS PADRE
LEFT JOIN dbo.PLA_PUESTO AS PP
	ON PP.CORR_EMPRESA = E.CORR_EMPRESA
   AND PP.CORR_PUESTO = EP.CORR_PUESTO
LEFT JOIN dbo.SC_TIPO_MODALIDAD AS TM
	ON TM.CORR_EMPRESA = E.CORR_EMPRESA
   AND TM.CORR_TIPO_MODALIDAD = EP.CORR_TIPO_MODALIDAD
WHERE E.CORR_EMPRESA = @CORR_EMPRESA
  AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
  AND (
		EXISTS (
			SELECT 1
			FROM UsuarioUnidades AS UU
			INNER JOIN THAmbito AS TH
				ON TH.CORR_EMPRESA = @CORR_EMPRESA
			   AND TH.CORR_UNIDAD = UU.CORR_UNIDAD
		)
		OR EP.CORR_UNIDAD IN (SELECT CORR_UNIDAD FROM UsuarioAmbito)
  )
ORDER BY PN.NOMBRE_COMPLETO", xWhere);

				var response = new List<SC_MOVIMIENTO_LOOKUP_EMPLEADOView>()
					.FromDataReader(reader)
					.ToList();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = true;
				objResultado.RowsAffected = response.Count;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		/// <summary>Puestos activos de una unidad (V_GEN_UNIDADES_PUESTO).</summary>
		public async Task<CResult> GetPuestosByUnidadAsync(List<CParameter> xWhere)
		{
			var objResultado = new CResult();

			try
			{
				// Qué hace: Filtra empleados activos según la jerarquía de unidades del organigrama.
				// Cómo lo hace: Si el usuario pertenece a Talento Humano (o sus hijas) ve todos; si no, solo los de su unidad o hijas.
				var reader = await objData.GetDataReader(CommandType.Text, @"
;WITH THRaices AS (
	SELECT U.CORR_EMPRESA, U.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = @CORR_EMPRESA
	  AND U.ACTIVO = CONVERT(BIT, 1)
	  AND (
			LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'1010101'
		 OR U.NOMBRE_UNIDAD LIKE N'%Departamento de Talento Humano%'
	  )
),
THAmbito AS (
	SELECT CORR_EMPRESA, CORR_UNIDAD
	FROM THRaices
	UNION ALL
	SELECT H.CORR_EMPRESA, H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN THAmbito AS P
		ON P.CORR_EMPRESA = H.CORR_EMPRESA
	   AND P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
),
UsuarioUnidades AS (
	SELECT DISTINCT EP_U.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	OUTER APPLY (
		SELECT TOP (1) EP0.CORR_UNIDAD
		FROM dbo.GEN_EMPLEADO_PUESTO AS EP0
		WHERE EP0.CORR_EMPRESA = E_U.CORR_EMPRESA
		  AND EP0.CORR_EMPLEADO = E_U.CORR_EMPLEADO
		ORDER BY EP0.FECHA_INGRESO DESC, EP0.FECHA_CREA DESC, EP0.CORR_PUESTO DESC
	) AS EP_U
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
	  AND EP_U.CORR_UNIDAD IS NOT NULL
	UNION
	SELECT DISTINCT JU.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		ON JU.CORR_EMPRESA = E_U.CORR_EMPRESA
	   AND JU.CORR_EMPLEADO = E_U.CORR_EMPLEADO
	   AND JU.ACTIVO = CONVERT(BIT, 1)
	   AND (JU.FECHA_FIN IS NULL OR JU.FECHA_FIN >= CAST(GETDATE() AS DATE))
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
),
UsuarioAmbito AS (
	SELECT CORR_UNIDAD FROM UsuarioUnidades
	UNION ALL
	SELECT H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN UsuarioAmbito AS P
		ON P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
)
SELECT
	CORR_EMPRESA,
	CORR_UNIDAD,
	CORR_PUESTO,
	CAST(NOMBRE_PUESTO AS NVARCHAR(200)) AS NOMBRE_PUESTO
FROM dbo.V_GEN_UNIDADES_PUESTO
WHERE CORR_EMPRESA = @CORR_EMPRESA
  AND CORR_UNIDAD = @CORR_UNIDAD
ORDER BY NOMBRE_PUESTO", xWhere);

				var response = new List<SC_MOVIMIENTO_LOOKUP_PUESTOView>().FromDataReader(reader).ToList();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = true;
				objResultado.RowsAffected = response.Count;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		/// <summary>Modalidades activas de la empresa.</summary>
		public async Task<CResult> GetModalidadesAsync(List<CParameter> xWhere)
		{
			var objResultado = new CResult();

			try
			{
				// Qué hace: Filtra empleados activos según la jerarquía de unidades del organigrama.
				// Cómo lo hace: Si el usuario pertenece a Talento Humano (o sus hijas) ve todos; si no, solo los de su unidad o hijas.
				var reader = await objData.GetDataReader(CommandType.Text, @"
;WITH THRaices AS (
	SELECT U.CORR_EMPRESA, U.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = @CORR_EMPRESA
	  AND U.ACTIVO = CONVERT(BIT, 1)
	  AND (
			LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'1010101'
		 OR U.NOMBRE_UNIDAD LIKE N'%Departamento de Talento Humano%'
	  )
),
THAmbito AS (
	SELECT CORR_EMPRESA, CORR_UNIDAD
	FROM THRaices
	UNION ALL
	SELECT H.CORR_EMPRESA, H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN THAmbito AS P
		ON P.CORR_EMPRESA = H.CORR_EMPRESA
	   AND P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
),
UsuarioUnidades AS (
	SELECT DISTINCT EP_U.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	OUTER APPLY (
		SELECT TOP (1) EP0.CORR_UNIDAD
		FROM dbo.GEN_EMPLEADO_PUESTO AS EP0
		WHERE EP0.CORR_EMPRESA = E_U.CORR_EMPRESA
		  AND EP0.CORR_EMPLEADO = E_U.CORR_EMPLEADO
		ORDER BY EP0.FECHA_INGRESO DESC, EP0.FECHA_CREA DESC, EP0.CORR_PUESTO DESC
	) AS EP_U
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
	  AND EP_U.CORR_UNIDAD IS NOT NULL
	UNION
	SELECT DISTINCT JU.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		ON JU.CORR_EMPRESA = E_U.CORR_EMPRESA
	   AND JU.CORR_EMPLEADO = E_U.CORR_EMPLEADO
	   AND JU.ACTIVO = CONVERT(BIT, 1)
	   AND (JU.FECHA_FIN IS NULL OR JU.FECHA_FIN >= CAST(GETDATE() AS DATE))
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
),
UsuarioAmbito AS (
	SELECT CORR_UNIDAD FROM UsuarioUnidades
	UNION ALL
	SELECT H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN UsuarioAmbito AS P
		ON P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
)
SELECT
	CORR_EMPRESA,
	CORR_TIPO_MODALIDAD,
	MODALIDAD_NOMBRE
FROM dbo.SC_TIPO_MODALIDAD
WHERE CORR_EMPRESA = @CORR_EMPRESA
ORDER BY MODALIDAD_NOMBRE", xWhere);

				var response = new List<SC_MOVIMIENTO_LOOKUP_MODALIDADView>().FromDataReader(reader).ToList();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = true;
				objResultado.RowsAffected = response.Count;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		/// <summary>Requisición ligada al movimiento (tab de consulta). Sin puente, Data = null.</summary>
		public async Task<CResult> GetRequisicionAsociadaAsync(List<CParameter> xWhere)
		{
			var objResultado = new CResult();

			try
			{
				// Qué hace: Filtra empleados activos según la jerarquía de unidades del organigrama.
				// Cómo lo hace: Si el usuario pertenece a Talento Humano (o sus hijas) ve todos; si no, solo los de su unidad o hijas.
				var reader = await objData.GetDataReader(CommandType.Text, @"
;WITH THRaices AS (
	SELECT U.CORR_EMPRESA, U.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = @CORR_EMPRESA
	  AND U.ACTIVO = CONVERT(BIT, 1)
	  AND (
			LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'1010101'
		 OR U.NOMBRE_UNIDAD LIKE N'%Departamento de Talento Humano%'
	  )
),
THAmbito AS (
	SELECT CORR_EMPRESA, CORR_UNIDAD
	FROM THRaices
	UNION ALL
	SELECT H.CORR_EMPRESA, H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN THAmbito AS P
		ON P.CORR_EMPRESA = H.CORR_EMPRESA
	   AND P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
),
UsuarioUnidades AS (
	SELECT DISTINCT EP_U.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	OUTER APPLY (
		SELECT TOP (1) EP0.CORR_UNIDAD
		FROM dbo.GEN_EMPLEADO_PUESTO AS EP0
		WHERE EP0.CORR_EMPRESA = E_U.CORR_EMPRESA
		  AND EP0.CORR_EMPLEADO = E_U.CORR_EMPLEADO
		ORDER BY EP0.FECHA_INGRESO DESC, EP0.FECHA_CREA DESC, EP0.CORR_PUESTO DESC
	) AS EP_U
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
	  AND EP_U.CORR_UNIDAD IS NOT NULL
	UNION
	SELECT DISTINCT JU.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		ON JU.CORR_EMPRESA = E_U.CORR_EMPRESA
	   AND JU.CORR_EMPLEADO = E_U.CORR_EMPLEADO
	   AND JU.ACTIVO = CONVERT(BIT, 1)
	   AND (JU.FECHA_FIN IS NULL OR JU.FECHA_FIN >= CAST(GETDATE() AS DATE))
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
),
UsuarioAmbito AS (
	SELECT CORR_UNIDAD FROM UsuarioUnidades
	UNION ALL
	SELECT H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN UsuarioAmbito AS P
		ON P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
)
SELECT
	MR.CORR_REQUISICION_PERSONAL,
	MR.CORR_REQUISICION_CANDIDATO,
	R.FECHA_REQUISICION,
	R.CORR_ESTADO_REQUISICION,
	CAST(CASE R.CORR_ESTADO_REQUISICION
		WHEN 1 THEN N'Borrador'
		WHEN 2 THEN N'En Aprobación'
		WHEN 3 THEN N'Devuelta'
		WHEN 4 THEN N'Rechazada'
		WHEN 5 THEN N'Aprobada'
		WHEN 6 THEN N'Publicada'
		WHEN 7 THEN N'En Reclutamiento'
		WHEN 8 THEN N'En Selección'
		WHEN 9 THEN N'En Contratación'
		WHEN 10 THEN N'Parcial Cubierta'
		WHEN 11 THEN N'Cerrada'
		WHEN 12 THEN N'Cancelada'
		ELSE N''
	END AS NVARCHAR(40)) AS NOMBRE_ESTADO,
	CAST(CASE
		WHEN LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'' THEN ISNULL(V.NOMBRE_UNIDAD, N'')
		ELSE LTRIM(RTRIM(U.CODIGO_UNIDAD)) + N' - ' + ISNULL(V.NOMBRE_UNIDAD, N'')
	END AS NVARCHAR(200)) AS DISPLAY_UNIDAD,
	V.NOMBRE_PUESTO,
	V.MODALIDAD_NOMBRE,
	V.CORR_TIPO_CONTRATACION,
	V.NOMBRE_TIPO_CONTRATACION,
	V.NOMBRE_TIPO_VACANTE,
	V.CANTIDAD_PLAZAS,
	V.PLAZAS_CUBIERTAS,
	V.SALARIO,
	V.TIEMPO_CONTRATO,
	V.HORARIO,
	CAST(V.CORR_EMPLEADO_SUSTITUTO AS NVARCHAR(50)) AS CORR_EMPLEADO_SUSTITUTO,
	V.JUSTIFICACION
FROM dbo.SC_MOVIMIENTO_REQUISICION AS MR
INNER JOIN dbo.V_SC_REQUISICION_PERSONAL AS V
	ON V.CORR_EMPRESA = MR.CORR_EMPRESA
   AND V.CORR_REQUISICION_PERSONAL = MR.CORR_REQUISICION_PERSONAL
INNER JOIN dbo.SC_REQUISICION_PERSONAL AS R
	ON R.CORR_EMPRESA = MR.CORR_EMPRESA
   AND R.CORR_REQUISICION_PERSONAL = MR.CORR_REQUISICION_PERSONAL
LEFT JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	ON U.CORR_EMPRESA = R.CORR_EMPRESA
   AND U.CORR_UNIDAD = R.CORR_UNIDAD
WHERE MR.CORR_EMPRESA = @CORR_EMPRESA
  AND MR.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL", xWhere);

				var response = new List<SC_MOVIMIENTO_REQUISICION_CARDView>().FromDataReader(reader).FirstOrDefault();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = true;
				objResultado.RowsAffected = response == null ? 0 : 1;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		/// <summary>Guarda fecha de ingreso y la fecha de fin ya calculada.</summary>
		public async Task<CResult> RegistrarFechaIngresoAsync(SC_MOVIMIENTO_PERSONALTable Data)
		{
			var objResultado = new CResult();

			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "FECHA_INGRESO_PROPUESTA", Value = ToSqlDate(Data.FECHA_INGRESO_PROPUESTA), DbType = DbType.Date },
					new() { ParameterName = "FECHA_FINALIZACION", Value = ToSqlDate(Data.FECHA_FINALIZACION), DbType = DbType.Date },
					new() { ParameterName = "USUARIO_ACTU", Value = Data.USUARIO_ACTU ?? string.Empty, DbType = DbType.String },
					new() { ParameterName = "ESTACION_ACTU", Value = Data.ESTACION_ACTU ?? string.Empty, DbType = DbType.String },
					new() { ParameterName = "FECHA_ACTU", Value = ToSqlDateTime(Data.FECHA_ACTU == default ? DateTime.Now : Data.FECHA_ACTU), DbType = DbType.DateTime },
				};

				var pWhere = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = DbType.Int32 },
					new() { ParameterName = "CORR_MOVIMIENTO_PERSONAL", Value = Data.CORR_MOVIMIENTO_PERSONAL, DbType = DbType.Int32 },
				};

				var reader = await objData.Update(_TableName, p, pWhere);
				var response = new List<SC_MOVIMIENTO_PERSONALView>().FromDataReader(reader).FirstOrDefault();
				reader.Close();

				objResultado.Data = response;
				objResultado.Result = response != null;
				objResultado.RowsAffected = response == null ? 0 : 1;
				objResultado.ErrorCode = response == null ? -1 : 0;
				objResultado.ErrorMessage = response == null
					? "No se pudo guardar la fecha de ingreso propuesta."
					: string.Empty;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		private List<CParameter> BuildWriteParameters(
			SC_MOVIMIENTO_PERSONALTable Data,
			bool includeKeys,
			bool includeCreateAudit)
		{
			var p = new List<CParameter>();

			if (includeKeys)
			{
				p.Add(new CParameter { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = DbType.Int32 });
				p.Add(new CParameter
				{
					ParameterName = "CORR_MOVIMIENTO_PERSONAL",
					Value = Data.CORR_MOVIMIENTO_PERSONAL,
					DbType = DbType.Int32,
					Direction = ParameterDirection.InputOutput,
				});
			}

			p.Add(new CParameter { ParameterName = "FECHA_ELABORACION", Value = ToSqlDate(Data.FECHA_ELABORACION), DbType = DbType.Date });
			p.Add(new CParameter { ParameterName = "ORIGEN_MOVIMIENTO", Value = Data.ORIGEN_MOVIMIENTO ?? "DIRECTO", DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "TIPO_MOVIMIENTO", Value = Data.TIPO_MOVIMIENTO ?? "PERMANENTE", DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "ESTADO_MOVIMIENTO", Value = Data.ESTADO_MOVIMIENTO ?? "DI", DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "CORR_EMPLEADO", Value = ToDbInt(Data.CORR_EMPLEADO), DbType = DbType.Int32 });
			p.Add(new CParameter { ParameterName = "NOMBRE_COMPLETO", Value = Data.NOMBRE_COMPLETO ?? string.Empty, DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "NUMERO_ID", Value = ToDbString(Data.NUMERO_ID), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "FECHA_INGRESO_PROPUESTA", Value = ToSqlDate(Data.FECHA_INGRESO_PROPUESTA), DbType = DbType.Date });
			p.Add(new CParameter { ParameterName = "FECHA_FINALIZACION", Value = ToSqlDate(Data.FECHA_FINALIZACION), DbType = DbType.Date });
			p.Add(new CParameter { ParameterName = "GERENCIA_ACTUAL", Value = ToDbString(Data.GERENCIA_ACTUAL), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "CORR_UNIDAD_ACTUAL", Value = ToDbInt(Data.CORR_UNIDAD_ACTUAL), DbType = DbType.Int32 });
			p.Add(new CParameter { ParameterName = "NOMBRE_UNIDAD_ACTUAL", Value = ToDbString(Data.NOMBRE_UNIDAD_ACTUAL), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "CORR_PUESTO_ACTUAL", Value = ToDbInt(Data.CORR_PUESTO_ACTUAL), DbType = DbType.Int32 });
			p.Add(new CParameter { ParameterName = "NOMBRE_PUESTO_ACTUAL", Value = ToDbString(Data.NOMBRE_PUESTO_ACTUAL), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "SALARIO_ACTUAL", Value = ToDbDecimal(Data.SALARIO_ACTUAL), DbType = DbType.Decimal });
			p.Add(new CParameter { ParameterName = "CORR_TIPO_MODALIDAD_ACTUAL", Value = ToDbInt(Data.CORR_TIPO_MODALIDAD_ACTUAL), DbType = DbType.Int32 });
			p.Add(new CParameter { ParameterName = "NOMBRE_MODALIDAD_ACTUAL", Value = ToDbString(Data.NOMBRE_MODALIDAD_ACTUAL), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "HORARIO_ACTUAL", Value = ToDbString(Data.HORARIO_ACTUAL), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "GERENCIA_PROPUESTA", Value = ToDbString(Data.GERENCIA_PROPUESTA), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "CORR_UNIDAD_PROPUESTA", Value = ToDbInt(Data.CORR_UNIDAD_PROPUESTA), DbType = DbType.Int32 });
			p.Add(new CParameter { ParameterName = "NOMBRE_UNIDAD_PROPUESTA", Value = ToDbString(Data.NOMBRE_UNIDAD_PROPUESTA), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "CORR_PUESTO_PROPUESTO", Value = ToDbInt(Data.CORR_PUESTO_PROPUESTO), DbType = DbType.Int32 });
			p.Add(new CParameter { ParameterName = "NOMBRE_PUESTO_PROPUESTO", Value = ToDbString(Data.NOMBRE_PUESTO_PROPUESTO), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "SALARIO_PROPUESTO", Value = ToDbDecimal(Data.SALARIO_PROPUESTO), DbType = DbType.Decimal });
			p.Add(new CParameter { ParameterName = "CORR_TIPO_MODALIDAD_PROPUESTA", Value = ToDbInt(Data.CORR_TIPO_MODALIDAD_PROPUESTA), DbType = DbType.Int32 });
			p.Add(new CParameter { ParameterName = "NOMBRE_MODALIDAD_PROPUESTA", Value = ToDbString(Data.NOMBRE_MODALIDAD_PROPUESTA), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "HORARIO_PROPUESTO", Value = ToDbString(Data.HORARIO_PROPUESTO), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "JUSTIFICACION", Value = ToDbString(Data.JUSTIFICACION), DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "FECHA_EFECTIVA", Value = ToSqlDate(Data.FECHA_EFECTIVA), DbType = DbType.Date });

			/* Confirmación solo se escribe en alta (default 0); Put Confirmar la actualiza aparte. */
			if (includeCreateAudit)
			{
				p.Add(new CParameter { ParameterName = "CONFIRMADO", Value = 0, DbType = DbType.Int32 });
				p.Add(new CParameter { ParameterName = "USUARIO_CONFIRMA", Value = DBNull.Value, DbType = DbType.String });
				p.Add(new CParameter { ParameterName = "FECHA_CONFIRMA", Value = DBNull.Value, DbType = DbType.DateTime });
				p.Add(new CParameter { ParameterName = "USUARIO_CREA", Value = Data.USUARIO_CREA, DbType = DbType.String });
				p.Add(new CParameter { ParameterName = "ESTACION_CREA", Value = Data.ESTACION_CREA, DbType = DbType.String });
				p.Add(new CParameter { ParameterName = "FECHA_CREA", Value = ToSqlDateTime(Data.FECHA_CREA), DbType = DbType.DateTime });
			}

			p.Add(new CParameter { ParameterName = "USUARIO_ACTU", Value = Data.USUARIO_ACTU, DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "ESTACION_ACTU", Value = Data.ESTACION_ACTU, DbType = DbType.String });
			p.Add(new CParameter { ParameterName = "FECHA_ACTU", Value = ToSqlDateTime(Data.FECHA_ACTU), DbType = DbType.DateTime });

			return p;
		}

		private static void SetError(CResult objResultado, Exception e)
		{
			objResultado.Data = null;
			objResultado.Result = false;
			objResultado.CodeHelper = 0;
			objResultado.ErrorCode = -1;
			objResultado.ErrorMessage = e.Message;
			objResultado.ErrorSource += $"[{e.Source}]";
		}

		public async Task<List<string>> GetLoginsJefesUnidadMovimientoAsync(int corrEmpresa, int corrMovimiento)
		{
			var logins = new List<string>();
			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
					new() { ParameterName = "CORR_MOVIMIENTO_PERSONAL", Value = corrMovimiento, DbType = DbType.Int32 },
				};

				// Qué hace: Filtra empleados activos según la jerarquía de unidades del organigrama.
				// Cómo lo hace: Si el usuario pertenece a Talento Humano (o sus hijas) ve todos; si no, solo los de su unidad o hijas.
				var reader = await objData.GetDataReader(CommandType.Text, @"
;WITH THRaices AS (
	SELECT U.CORR_EMPRESA, U.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = @CORR_EMPRESA
	  AND U.ACTIVO = CONVERT(BIT, 1)
	  AND (
			LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'1010101'
		 OR U.NOMBRE_UNIDAD LIKE N'%Departamento de Talento Humano%'
	  )
),
THAmbito AS (
	SELECT CORR_EMPRESA, CORR_UNIDAD
	FROM THRaices
	UNION ALL
	SELECT H.CORR_EMPRESA, H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN THAmbito AS P
		ON P.CORR_EMPRESA = H.CORR_EMPRESA
	   AND P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
),
UsuarioUnidades AS (
	SELECT DISTINCT EP_U.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	OUTER APPLY (
		SELECT TOP (1) EP0.CORR_UNIDAD
		FROM dbo.GEN_EMPLEADO_PUESTO AS EP0
		WHERE EP0.CORR_EMPRESA = E_U.CORR_EMPRESA
		  AND EP0.CORR_EMPLEADO = E_U.CORR_EMPLEADO
		ORDER BY EP0.FECHA_INGRESO DESC, EP0.FECHA_CREA DESC, EP0.CORR_PUESTO DESC
	) AS EP_U
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
	  AND EP_U.CORR_UNIDAD IS NOT NULL
	UNION
	SELECT DISTINCT JU.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		ON JU.CORR_EMPRESA = E_U.CORR_EMPRESA
	   AND JU.CORR_EMPLEADO = E_U.CORR_EMPLEADO
	   AND JU.ACTIVO = CONVERT(BIT, 1)
	   AND (JU.FECHA_FIN IS NULL OR JU.FECHA_FIN >= CAST(GETDATE() AS DATE))
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
),
UsuarioAmbito AS (
	SELECT CORR_UNIDAD FROM UsuarioUnidades
	UNION ALL
	SELECT H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN UsuarioAmbito AS P
		ON P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
)
SELECT DISTINCT LTRIM(RTRIM(PU.LOGIN_SISTEMA)) AS LOGIN_DESTINO
FROM dbo.SC_MOVIMIENTO_PERSONAL AS M
INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
	ON J.CORR_EMPRESA = M.CORR_EMPRESA
   AND J.CORR_UNIDAD = ISNULL(M.CORR_UNIDAD_ACTUAL, M.CORR_UNIDAD_PROPUESTA)
   AND J.ACTIVO = 1
   AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
INNER JOIN dbo.GEN_EMPLEADO AS E
	ON E.CORR_EMPRESA = J.CORR_EMPRESA
   AND E.CORR_EMPLEADO = J.CORR_EMPLEADO
   AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
	ON PU.CORR_PERSONA = E.CORR_PERSONA
WHERE M.CORR_EMPRESA = @CORR_EMPRESA
  AND M.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL
  AND NULLIF(LTRIM(RTRIM(PU.LOGIN_SISTEMA)), N'') IS NOT NULL;", p);

				while (reader.Read())
				{
					var login = reader["LOGIN_DESTINO"]?.ToString()?.Trim();
					if (!string.IsNullOrWhiteSpace(login)
						&& !logins.Exists(x => string.Equals(x, login, StringComparison.OrdinalIgnoreCase)))
					{
						logins.Add(login);
					}
				}
				reader.Close();
			}
			finally
			{
				objData.objConnection.Close();
			}

			return logins;
		}

		public async Task<List<string>> GetLoginsSeguimientoRequisicionMovimientoAsync(int corrEmpresa, int corrMovimiento)
		{
			var logins = new List<string>();
			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
					new() { ParameterName = "CORR_MOVIMIENTO_PERSONAL", Value = corrMovimiento, DbType = DbType.Int32 },
				};

				var reader = await objData.GetDataReader(CommandType.Text, @"
;WITH Origen AS (
	SELECT
		RQ.USUARIO_CREA,
		RQ.CORR_EMPRESA,
		RQ.CORR_UNIDAD
	FROM dbo.SC_MOVIMIENTO_REQUISICION AS MR
	INNER JOIN dbo.SC_REQUISICION_PERSONAL AS RQ
		ON RQ.CORR_EMPRESA = MR.CORR_EMPRESA
	   AND RQ.CORR_REQUISICION_PERSONAL = MR.CORR_REQUISICION_PERSONAL
	WHERE MR.CORR_EMPRESA = @CORR_EMPRESA
	  AND MR.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL
), JefesReq AS (
	SELECT DISTINCT LTRIM(RTRIM(PU.LOGIN_SISTEMA)) AS LOGIN_DESTINO
	FROM Origen AS O
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
		ON J.CORR_EMPRESA = O.CORR_EMPRESA
	   AND J.CORR_UNIDAD = O.CORR_UNIDAD
	   AND J.ACTIVO = 1
	   AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
	INNER JOIN dbo.GEN_EMPLEADO AS GE
		ON GE.CORR_EMPRESA = J.CORR_EMPRESA
	   AND GE.CORR_EMPLEADO = J.CORR_EMPLEADO
	   AND ISNULL(GE.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
		ON PU.CORR_PERSONA = GE.CORR_PERSONA
	WHERE NULLIF(LTRIM(RTRIM(PU.LOGIN_SISTEMA)), N'') IS NOT NULL
)
SELECT DISTINCT LTRIM(RTRIM(X.LOGIN_DESTINO)) AS LOGIN_DESTINO
FROM (
	SELECT O.USUARIO_CREA AS LOGIN_DESTINO
	FROM Origen AS O

	UNION

	SELECT J.LOGIN_DESTINO
	FROM JefesReq AS J

	UNION

	SELECT PU.LOGIN_SISTEMA AS LOGIN_DESTINO
	FROM dbo.SC_MOVIMIENTO_PERSONAL AS M
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		ON JU.CORR_EMPRESA = M.CORR_EMPRESA
	   AND JU.CORR_UNIDAD = ISNULL(M.CORR_UNIDAD_ACTUAL, M.CORR_UNIDAD_PROPUESTA)
	   AND JU.ACTIVO = 1
	   AND (JU.FECHA_FIN IS NULL OR JU.FECHA_FIN >= CAST(GETDATE() AS DATE))
	INNER JOIN dbo.GEN_EMPLEADO AS GE
		ON GE.CORR_EMPRESA = JU.CORR_EMPRESA
	   AND GE.CORR_EMPLEADO = JU.CORR_EMPLEADO
	   AND ISNULL(GE.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
		ON PU.CORR_PERSONA = GE.CORR_PERSONA
	WHERE M.CORR_EMPRESA = @CORR_EMPRESA
	  AND M.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL
	  AND NOT EXISTS (SELECT 1 FROM JefesReq)
) AS X
WHERE NULLIF(LTRIM(RTRIM(X.LOGIN_DESTINO)), N'') IS NOT NULL;", p);

				while (reader.Read())
				{
					var login = reader["LOGIN_DESTINO"]?.ToString()?.Trim();
					if (!string.IsNullOrWhiteSpace(login)
						&& !logins.Exists(x => string.Equals(x, login, StringComparison.OrdinalIgnoreCase)))
					{
						logins.Add(login);
					}
				}
				reader.Close();
			}
			finally
			{
				objData.objConnection.Close();
			}

			return logins;
		}

		public async Task<SC_MOVIMIENTO_AUDIENCIA_NOTIF_DTO> GetAudienciaNotificacionMovimientoAsync(
			int corrEmpresa,
			int corrMovimiento)
		{
			var dto = new SC_MOVIMIENTO_AUDIENCIA_NOTIF_DTO();
			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
					new() { ParameterName = "CORR_MOVIMIENTO_PERSONAL", Value = corrMovimiento, DbType = DbType.Int32 },
				};

				var reader = await objData.GetDataReader(CommandType.Text, @"
;WITH Req AS (
	SELECT TOP 1
		RQ.CORR_REQUISICION_PERSONAL,
		LTRIM(RTRIM(RQ.USUARIO_CREA)) AS LOGIN_CREADOR,
		RQ.CORR_EMPRESA,
		RQ.CORR_UNIDAD
	FROM dbo.SC_MOVIMIENTO_REQUISICION AS MR
	INNER JOIN dbo.SC_REQUISICION_PERSONAL AS RQ
		ON RQ.CORR_EMPRESA = MR.CORR_EMPRESA
	   AND RQ.CORR_REQUISICION_PERSONAL = MR.CORR_REQUISICION_PERSONAL
	WHERE MR.CORR_EMPRESA = @CORR_EMPRESA
	  AND MR.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL
	ORDER BY RQ.CORR_REQUISICION_PERSONAL DESC
),
Base AS (
	SELECT
		COALESCE(R.LOGIN_CREADOR, NULLIF(LTRIM(RTRIM(M.USUARIO_CREA)), N'')) AS LOGIN_CREADOR,
		M.CORR_EMPRESA,
		COALESCE(R.CORR_UNIDAD, M.CORR_UNIDAD_ACTUAL, M.CORR_UNIDAD_PROPUESTA) AS CORR_UNIDAD_REF,
		R.CORR_REQUISICION_PERSONAL
	FROM dbo.SC_MOVIMIENTO_PERSONAL AS M
	LEFT JOIN Req AS R ON 1 = 1
	WHERE M.CORR_EMPRESA = @CORR_EMPRESA
	  AND M.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL
),
UnidadCreador AS (
	SELECT TOP 1 EP.CORR_UNIDAD, UN.CORR_UNIDAD_PADRE, B.CORR_EMPRESA
	FROM Base AS B
	INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
		ON LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = B.LOGIN_CREADOR
	INNER JOIN dbo.GEN_EMPLEADO AS E
		ON E.CORR_PERSONA = PU.CORR_PERSONA
	   AND E.CORR_EMPRESA = B.CORR_EMPRESA
	   AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.GEN_EMPLEADO_PUESTO AS EP
		ON EP.CORR_EMPRESA = E.CORR_EMPRESA
	   AND EP.CORR_EMPLEADO = E.CORR_EMPLEADO
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS UN
		ON UN.CORR_EMPRESA = EP.CORR_EMPRESA
	   AND UN.CORR_UNIDAD = EP.CORR_UNIDAD
	ORDER BY CASE WHEN UN.ACTIVO = 1 THEN 0 ELSE 1 END, UN.CORR_NIVEL DESC, EP.CORR_UNIDAD DESC
),
UnidadJi AS (
	SELECT CASE
		WHEN UC.CORR_UNIDAD_PADRE IS NOT NULL
		 AND EXISTS (
			SELECT 1
			FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
			INNER JOIN dbo.GEN_EMPLEADO AS GE
				ON GE.CORR_EMPRESA = J.CORR_EMPRESA
			   AND GE.CORR_EMPLEADO = J.CORR_EMPLEADO
			   AND ISNULL(GE.ACTIVO_EMPLEADO, 0) = 1
			INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
				ON PU.CORR_PERSONA = GE.CORR_PERSONA
			INNER JOIN Base AS B
				ON UPPER(LTRIM(RTRIM(PU.LOGIN_SISTEMA))) = UPPER(B.LOGIN_CREADOR)
			WHERE J.CORR_EMPRESA = UC.CORR_EMPRESA
			  AND J.CORR_UNIDAD = UC.CORR_UNIDAD
			  AND J.ACTIVO = 1
			  AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
		 )
		THEN UC.CORR_UNIDAD_PADRE
		ELSE UC.CORR_UNIDAD
	END AS CORR_UNIDAD,
	UC.CORR_EMPRESA
	FROM UnidadCreador AS UC
)
SELECT LTRIM(RTRIM(X.LOGIN_DESTINO)) AS LOGIN_DESTINO, X.ROL
FROM (
	SELECT B.LOGIN_CREADOR AS LOGIN_DESTINO, N'CREADOR' AS ROL
	FROM Base AS B

	UNION

	SELECT PU.LOGIN_SISTEMA, N'JU'
	FROM Base AS B
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
		ON J.CORR_EMPRESA = B.CORR_EMPRESA
	   AND J.CORR_UNIDAD = B.CORR_UNIDAD_REF
	   AND J.ACTIVO = 1
	   AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
	INNER JOIN dbo.GEN_EMPLEADO AS GE
		ON GE.CORR_EMPRESA = J.CORR_EMPRESA
	   AND GE.CORR_EMPLEADO = J.CORR_EMPLEADO
	   AND ISNULL(GE.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
		ON PU.CORR_PERSONA = GE.CORR_PERSONA

	UNION

	SELECT PU.LOGIN_SISTEMA, N'JI'
	FROM UnidadJi AS U
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
		ON J.CORR_EMPRESA = U.CORR_EMPRESA
	   AND J.CORR_UNIDAD = U.CORR_UNIDAD
	   AND J.ACTIVO = 1
	   AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
	INNER JOIN dbo.GEN_EMPLEADO AS GE
		ON GE.CORR_EMPRESA = J.CORR_EMPRESA
	   AND GE.CORR_EMPLEADO = J.CORR_EMPLEADO
	   AND ISNULL(GE.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
		ON PU.CORR_PERSONA = GE.CORR_PERSONA

	UNION

	SELECT RO.LOGIN_SISTEMA, N'OBSERVADOR'
	FROM Base AS B
	INNER JOIN dbo.SC_REQUISICION_OBSERVADORES AS RO
		ON RO.CORR_EMPRESA = B.CORR_EMPRESA
	   AND RO.ACTIVO = 1
	   AND B.CORR_REQUISICION_PERSONAL IS NOT NULL
	   AND (
			(RO.TIPO_OBSERVADOR = N'DEFECTO' AND ISNULL(RO.CORR_REQUISICION_PERSONAL, 0) = 0)
			OR RO.CORR_REQUISICION_PERSONAL = B.CORR_REQUISICION_PERSONAL
	   )
) AS X
WHERE NULLIF(LTRIM(RTRIM(X.LOGIN_DESTINO)), N'') IS NOT NULL;", p);

				while (reader.Read())
				{
					var login = reader["LOGIN_DESTINO"]?.ToString()?.Trim();
					if (string.IsNullOrWhiteSpace(login))
					{
						continue;
					}

					var rol = reader["ROL"]?.ToString()?.Trim();
					if (string.Equals(rol, "CREADOR", StringComparison.OrdinalIgnoreCase))
					{
						dto.LOGIN_CREADOR = login;
					}
					else if (string.Equals(rol, "JU", StringComparison.OrdinalIgnoreCase)
						&& !dto.LOGINS_JU.Exists(x => string.Equals(x, login, StringComparison.OrdinalIgnoreCase)))
					{
						dto.LOGINS_JU.Add(login);
					}
					else if (string.Equals(rol, "JI", StringComparison.OrdinalIgnoreCase)
						&& !dto.LOGINS_JI.Exists(x => string.Equals(x, login, StringComparison.OrdinalIgnoreCase)))
					{
						dto.LOGINS_JI.Add(login);
					}
					else if (string.Equals(rol, "OBSERVADOR", StringComparison.OrdinalIgnoreCase)
						&& !dto.LOGINS_OBSERVADOR.Exists(x => string.Equals(x, login, StringComparison.OrdinalIgnoreCase)))
					{
						dto.LOGINS_OBSERVADOR.Add(login);
					}
				}
				reader.Close();
			}
			finally
			{
				objData.objConnection.Close();
			}

			return dto;
		}

		public async Task<int> ResolverUnidadDocumentoAsync(int corrEmpresa, int corrMovimiento, string login)
		{
			var unidad = 0;
			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "@CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
					new() { ParameterName = "@CORR_MOVIMIENTO_PERSONAL", Value = corrMovimiento, DbType = DbType.Int32 },
					new() { ParameterName = "@LOGIN_SISTEMA", Value = login ?? string.Empty, DbType = DbType.String },
				};
				var reader = await objData.GetDataReader(CommandType.Text, _UnidadDocumentoSql, p);
				if (reader.Read() && reader["CORR_UNIDAD"] != DBNull.Value)
				{
					unidad = Convert.ToInt32(reader["CORR_UNIDAD"]);
				}
				reader.Close();
			}
			finally
			{
				objData.objConnection.Close();
			}

			return unidad;
		}

		public async Task<CResult> GetAccionesBandejaTHAsync(
			int corrEmpresa,
			int corrMovimiento,
			string login)
		{
			var objResultado = new CResult();
			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "@CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
					new() { ParameterName = "@CORR_MOVIMIENTO_PERSONAL", Value = corrMovimiento, DbType = DbType.Int32 },
					new() { ParameterName = "@LOGIN_SISTEMA", Value = login ?? string.Empty, DbType = DbType.String },
				};
				var reader = await objData.GetDataReader(CommandType.Text, @"
;WITH THRaices AS (
	SELECT U.CORR_EMPRESA, U.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = @CORR_EMPRESA
	  AND U.ACTIVO = 1
	  AND (
		LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'1010101'
		OR UPPER(LTRIM(RTRIM(ISNULL(U.NOMBRE_UNIDAD, N'')))) LIKE N'%TALENTO HUMANO%'
		OR UPPER(LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N'')))) LIKE N'%TALENTO HUMANO%'
		OR UPPER(LTRIM(RTRIM(ISNULL(U.NOMBRE_UNIDAD, N'')))) LIKE N'%RECURSOS HUMANOS%'
		OR UPPER(LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N'')))) LIKE N'%RECURSOS HUMANOS%'
	  )
), THAmbito AS (
	SELECT CORR_EMPRESA, CORR_UNIDAD
	FROM THRaices

	UNION ALL

	SELECT H.CORR_EMPRESA, H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN THAmbito AS P
		ON P.CORR_EMPRESA = H.CORR_EMPRESA
	   AND P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = 1
), THUsuarios AS (
	SELECT TH.CORR_EMPRESA
	FROM THAmbito AS TH
	WHERE EXISTS (
		SELECT 1
		FROM dbo.GEN_PERSONA_USUARIO AS PU
		INNER JOIN dbo.GEN_EMPLEADO AS E
			ON E.CORR_PERSONA = PU.CORR_PERSONA
		   AND E.CORR_EMPRESA = TH.CORR_EMPRESA
		   AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
		INNER JOIN dbo.GEN_EMPLEADO_PUESTO AS EP
			ON EP.CORR_EMPRESA = E.CORR_EMPRESA
		   AND EP.CORR_EMPLEADO = E.CORR_EMPLEADO
		   AND EP.CORR_UNIDAD = TH.CORR_UNIDAD
		WHERE UPPER(LTRIM(RTRIM(PU.LOGIN_SISTEMA))) =
			  UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
	)
	OR EXISTS (
		SELECT 1
		FROM dbo.SC_UNIDADES_USUARIO AS SU
		WHERE SU.CORR_EMPRESA = TH.CORR_EMPRESA
		  AND SU.CORR_UNIDAD = TH.CORR_UNIDAD
		  AND UPPER(LTRIM(RTRIM(SU.LOGIN_SISTEMA))) =
			  UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
	)
	OR EXISTS (
		SELECT 1
		FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		INNER JOIN dbo.GEN_EMPLEADO AS E
			ON E.CORR_EMPRESA = JU.CORR_EMPRESA
		   AND E.CORR_EMPLEADO = JU.CORR_EMPLEADO
		INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
			ON PU.CORR_PERSONA = E.CORR_PERSONA
		WHERE JU.CORR_EMPRESA = TH.CORR_EMPRESA
		  AND JU.CORR_UNIDAD = TH.CORR_UNIDAD
		  AND JU.ACTIVO = 1
		  AND (JU.FECHA_FIN IS NULL OR JU.FECHA_FIN >= CAST(GETDATE() AS DATE))
		  AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
		  AND UPPER(LTRIM(RTRIM(PU.LOGIN_SISTEMA))) =
			  UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
	)
)
SELECT
	ISNULL((
		SELECT TOP (1) CONVERT(BIT, 1)
		FROM THUsuarios AS THU
		WHERE THU.CORR_EMPRESA = M.CORR_EMPRESA
	), CONVERT(BIT, 0)) AS PUEDE_PROCESAR,
	ISNULL((
		SELECT TOP (1) CONVERT(BIT, 1)
		FROM THUsuarios AS THU
		WHERE THU.CORR_EMPRESA = M.CORR_EMPRESA
	), CONVERT(BIT, 0)) AS PUEDE_CONFIRMAR
FROM dbo.SC_MOVIMIENTO_PERSONAL AS M
WHERE M.CORR_EMPRESA = @CORR_EMPRESA
  AND M.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL
OPTION (MAXRECURSION 100)", p);

				var acciones = new SC_MOVIMIENTO_PERSONAL_ACCIONESView
				{
					CORR_MOVIMIENTO_PERSONAL = corrMovimiento,
				};
				if (reader.Read())
				{
					acciones.PUEDE_PROCESAR =
						reader["PUEDE_PROCESAR"] != DBNull.Value
						&& Convert.ToBoolean(reader["PUEDE_PROCESAR"]);
					acciones.PUEDE_CONFIRMAR =
						reader["PUEDE_CONFIRMAR"] != DBNull.Value
						&& Convert.ToBoolean(reader["PUEDE_CONFIRMAR"]);
				}
				reader.Close();

				objResultado.Data = acciones;
				objResultado.Result = true;
				objResultado.RowsAffected = 1;
				objResultado.ErrorCode = 0;
				objResultado.ErrorMessage = string.Empty;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		public async Task<CResult> GetAccionesFlujoAsync(int corrEmpresa, int corrMovimiento, string login)
		{
			var objResultado = new CResult();
			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "@CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
					new() { ParameterName = "@CORR_MOVIMIENTO_PERSONAL", Value = corrMovimiento, DbType = DbType.Int32 },
					new() { ParameterName = "@LOGIN_SISTEMA", Value = login ?? string.Empty, DbType = DbType.String },
				};
				var reader = await objData.GetDataReader(CommandType.Text, @"

;WITH THRaices AS (
	SELECT U.CORR_EMPRESA, U.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = @CORR_EMPRESA
	  AND U.ACTIVO = 1
	  AND (
		LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'1010101'
		OR UPPER(LTRIM(RTRIM(ISNULL(U.NOMBRE_UNIDAD, N'')))) LIKE N'%TALENTO HUMANO%'
		OR UPPER(LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N'')))) LIKE N'%TALENTO HUMANO%'
		OR UPPER(LTRIM(RTRIM(ISNULL(U.NOMBRE_UNIDAD, N'')))) LIKE N'%RECURSOS HUMANOS%'
		OR UPPER(LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N'')))) LIKE N'%RECURSOS HUMANOS%'
	  )
), THAmbito AS (
	SELECT CORR_EMPRESA, CORR_UNIDAD FROM THRaices
	UNION ALL
	SELECT H.CORR_EMPRESA, H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN THAmbito AS P
		ON P.CORR_EMPRESA = H.CORR_EMPRESA
	   AND P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = 1
), THUsuarios AS (
	SELECT DISTINCT TH.CORR_EMPRESA
	FROM THAmbito AS TH
	WHERE EXISTS (
		SELECT 1
		FROM dbo.GEN_PERSONA_USUARIO AS PU
		INNER JOIN dbo.GEN_EMPLEADO AS E
			ON E.CORR_PERSONA = PU.CORR_PERSONA
		   AND E.CORR_EMPRESA = TH.CORR_EMPRESA
		   AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
		INNER JOIN dbo.GEN_EMPLEADO_PUESTO AS EP
			ON EP.CORR_EMPRESA = E.CORR_EMPRESA
		   AND EP.CORR_EMPLEADO = E.CORR_EMPLEADO
		   AND EP.CORR_UNIDAD = TH.CORR_UNIDAD
		WHERE UPPER(LTRIM(RTRIM(PU.LOGIN_SISTEMA))) =
			  UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
	)
	OR EXISTS (
		SELECT 1
		FROM dbo.SC_UNIDADES_USUARIO AS SU
		WHERE SU.CORR_EMPRESA = TH.CORR_EMPRESA
		  AND SU.CORR_UNIDAD = TH.CORR_UNIDAD
		  AND UPPER(LTRIM(RTRIM(SU.LOGIN_SISTEMA))) =
			  UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
	)
	OR EXISTS (
		SELECT 1
		FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		INNER JOIN dbo.GEN_EMPLEADO AS E
			ON E.CORR_EMPRESA = JU.CORR_EMPRESA
		   AND E.CORR_EMPLEADO = JU.CORR_EMPLEADO
		INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
			ON PU.CORR_PERSONA = E.CORR_PERSONA
		WHERE JU.CORR_EMPRESA = TH.CORR_EMPRESA
		  AND JU.CORR_UNIDAD = TH.CORR_UNIDAD
		  AND JU.ACTIVO = 1
		  AND (JU.FECHA_FIN IS NULL OR JU.FECHA_FIN >= CAST(GETDATE() AS DATE))
		  AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
		  AND UPPER(LTRIM(RTRIM(PU.LOGIN_SISTEMA))) =
			  UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
	)
)
SELECT
	M.CORR_MOVIMIENTO_PERSONAL,
	CASE
		WHEN M.ORIGEN_MOVIMIENTO = 'DIRECTO'
		 AND M.TIPO_MOVIMIENTO IN ('ASCENSO', 'TRASLADO')
		 AND M.ESTADO_MOVIMIENTO IN ('DI', 'OB')
		THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT)
	END AS PUEDE_ENVIAR,
	CASE
		WHEN BASE.PUEDE_ACTUAR = 1 AND ISNULL(ACC.HAY_APROBAR, 0) = 1
		THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT)
	END AS PUEDE_APROBAR,
	CASE
		WHEN BASE.PUEDE_ACTUAR = 1 AND ISNULL(ACC.HAY_DEVOLVER, 0) = 1
		THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT)
	END AS PUEDE_DEVOLVER,
	CASE
		WHEN BASE.PUEDE_ACTUAR = 1 AND ISNULL(ACC.HAY_RECHAZAR, 0) = 1
		THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT)
	END AS PUEDE_RECHAZAR,
	CASE
		WHEN ISNULL(M.CONFIRMADO, 0) = 1
		 AND (
			(M.ORIGEN_MOVIMIENTO = 'DIRECTO' AND M.ESTADO_MOVIMIENTO = 'AP')
		 OR (
			M.ORIGEN_MOVIMIENTO = 'REQUISICION'
			AND EXISTS (
				SELECT 1
				FROM dbo.SC_MOVIMIENTO_REQUISICION AS MRX
				INNER JOIN dbo.SC_REQUISICION_PERSONAL AS RX
					ON RX.CORR_EMPRESA = MRX.CORR_EMPRESA
				   AND RX.CORR_REQUISICION_PERSONAL = MRX.CORR_REQUISICION_PERSONAL
				INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS UX
					ON UX.CORR_EMPRESA = RX.CORR_EMPRESA
				   AND UX.CORR_UNIDAD = RX.CORR_UNIDAD
				WHERE MRX.CORR_EMPRESA = M.CORR_EMPRESA
				  AND MRX.CORR_MOVIMIENTO_PERSONAL = M.CORR_MOVIMIENTO_PERSONAL
				  AND (
					UPPER(LTRIM(RTRIM(ISNULL(RX.USUARIO_CREA, N'')))) =
					UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
					OR EXISTS (
						SELECT 1
						FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
						INNER JOIN dbo.GEN_EMPLEADO AS E
							ON E.CORR_EMPRESA = J.CORR_EMPRESA AND E.CORR_EMPLEADO = J.CORR_EMPLEADO
						INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
							ON PU.CORR_PERSONA = E.CORR_PERSONA
						WHERE J.CORR_EMPRESA = RX.CORR_EMPRESA
						  AND J.CORR_UNIDAD IN (RX.CORR_UNIDAD, UX.CORR_UNIDAD_PADRE)
						  AND J.ACTIVO = 1
						  AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
						  AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
						  AND UPPER(LTRIM(RTRIM(PU.LOGIN_SISTEMA))) =
							  UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
					)
					OR EXISTS (
						SELECT 1
						FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS GG
						INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
							ON J.CORR_EMPRESA = GG.CORR_EMPRESA AND J.CORR_UNIDAD = GG.CORR_UNIDAD
						INNER JOIN dbo.GEN_EMPLEADO AS E
							ON E.CORR_EMPRESA = J.CORR_EMPRESA AND E.CORR_EMPLEADO = J.CORR_EMPLEADO
						INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
							ON PU.CORR_PERSONA = E.CORR_PERSONA
						WHERE GG.CORR_EMPRESA = RX.CORR_EMPRESA
						  AND GG.ACTIVO = 1
						  AND (
							UPPER(LTRIM(RTRIM(ISNULL(GG.NOMBRE_UNIDAD, N'')))) LIKE N'%GERENCIA GENERAL%'
							OR UPPER(LTRIM(RTRIM(ISNULL(GG.CODIGO_UNIDAD, N'')))) LIKE N'%GERENCIA GENERAL%'
						  )
						  AND J.ACTIVO = 1
						  AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
						  AND ISNULL(E.ACTIVO_EMPLEADO, 0) = 1
						  AND UPPER(LTRIM(RTRIM(PU.LOGIN_SISTEMA))) =
							  UPPER(LTRIM(RTRIM(@LOGIN_SISTEMA)))
					)
				  )
			)
		 OR EXISTS (
			SELECT 1
			FROM THUsuarios AS THU
			WHERE THU.CORR_EMPRESA = M.CORR_EMPRESA
		 )
		 )
		)
		THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT)
	END AS PUEDE_CONFIRMAR,
	CASE
		WHEN EXISTS (
			SELECT 1
			FROM THUsuarios AS THU
			WHERE THU.CORR_EMPRESA = M.CORR_EMPRESA
		)
		THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT)
	END AS PUEDE_PROCESAR,
	ISNULL(UND.CORR_UNIDAD, 0) AS CORR_UNIDAD_DOCUMENTO
FROM dbo.SC_MOVIMIENTO_PERSONAL AS M
LEFT JOIN dbo.SEG_FLUJO_INSTANCIA AS I
	ON I.CORR_EMPRESA = M.CORR_EMPRESA
   AND I.CORR_DOCUMENTO = M.CORR_MOVIMIENTO_PERSONAL
   AND I.ACTIVO = 1
   AND I.CORR_TIPO_DOCUMENTO = (
		SELECT TOP 1 TD.CORR_TIPO_DOCUMENTO
		FROM dbo.SEG_FLUJO_TIPO_DOCUMENTO AS TD
		WHERE TD.CORR_EMPRESA = M.CORR_EMPRESA
		  AND TD.CODIGO_OPCION = N'SC_MOVIMIENTO_PERSONAL'
		  AND TD.ACTIVO = 1
   )
OUTER APPLY (
" + _UnidadDocumentoSql + @"
) AS UND
OUTER APPLY (
	SELECT
		MAX(CASE
			WHEN AE.CORR_TIPO_MOVIMIENTO = 1
			  OR (AE.CORR_TIPO_MOVIMIENTO = 3 AND ED.NOMBRE_ESTADO LIKE N'Aprobad%')
			THEN 1 ELSE 0 END) AS HAY_APROBAR,
		MAX(CASE WHEN AE.CORR_TIPO_MOVIMIENTO = 2 THEN 1 ELSE 0 END) AS HAY_DEVOLVER,
		MAX(CASE
			WHEN AE.CORR_TIPO_MOVIMIENTO = 3
			 AND (ED.NOMBRE_ESTADO LIKE N'Rechaz%' OR ED.NOMBRE_ESTADO LIKE N'Deneg%')
			THEN 1 ELSE 0 END) AS HAY_RECHAZAR
	FROM dbo.SEG_FLUJO_PASO_ACCION_ESTADO AS AE
	LEFT JOIN dbo.SEG_FLUJO_ESTADO AS ED
		ON ED.CORR_EMPRESA = AE.CORR_EMPRESA AND ED.CORR_ESTADO = AE.CORR_ESTADO_DESTINO
	WHERE AE.CORR_EMPRESA = I.CORR_EMPRESA
	  AND AE.CORR_FLUJO_PROCESO = I.CORR_FLUJO_PROCESO
	  AND AE.CORR_PASO = I.CORR_PASO_ACTUAL
	  AND AE.ACTIVO = 1
	  AND AE.PERMITIDO = 1
) AS ACC
CROSS APPLY (
	SELECT CASE
		WHEN M.ORIGEN_MOVIMIENTO = 'DIRECTO'
		 AND M.TIPO_MOVIMIENTO IN ('ASCENSO', 'TRASLADO')
		 AND M.ESTADO_MOVIMIENTO = 'SO'
		 AND I.CORR_INSTANCIA IS NOT NULL
		 AND EXISTS (
				SELECT 1
				FROM dbo.SEG_FLUJO_NOTIFICACION AS N
				WHERE N.CORR_EMPRESA = I.CORR_EMPRESA
				  AND N.CORR_INSTANCIA = I.CORR_INSTANCIA
				  AND N.LOGIN_SISTEMA_DESTINO = @LOGIN_SISTEMA
				  AND ISNULL(N.PROCESADO, 0) = 0
			)
		THEN 1 ELSE 0
	END AS PUEDE_ACTUAR
) AS BASE
WHERE M.CORR_EMPRESA = @CORR_EMPRESA
  AND M.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL
OPTION (MAXRECURSION 100)", p);

				var acciones = new SC_MOVIMIENTO_PERSONAL_ACCIONESView
				{
					CORR_MOVIMIENTO_PERSONAL = corrMovimiento,
				};
				if (reader.Read())
				{
					acciones.PUEDE_ENVIAR = reader["PUEDE_ENVIAR"] != DBNull.Value && Convert.ToBoolean(reader["PUEDE_ENVIAR"]);
					acciones.PUEDE_APROBAR = reader["PUEDE_APROBAR"] != DBNull.Value && Convert.ToBoolean(reader["PUEDE_APROBAR"]);
					acciones.PUEDE_DEVOLVER = reader["PUEDE_DEVOLVER"] != DBNull.Value && Convert.ToBoolean(reader["PUEDE_DEVOLVER"]);
					acciones.PUEDE_RECHAZAR = reader["PUEDE_RECHAZAR"] != DBNull.Value && Convert.ToBoolean(reader["PUEDE_RECHAZAR"]);
					acciones.PUEDE_CONFIRMAR = reader["PUEDE_CONFIRMAR"] != DBNull.Value && Convert.ToBoolean(reader["PUEDE_CONFIRMAR"]);
					acciones.PUEDE_PROCESAR = reader["PUEDE_PROCESAR"] != DBNull.Value && Convert.ToBoolean(reader["PUEDE_PROCESAR"]);
					acciones.CORR_UNIDAD_DOCUMENTO = reader["CORR_UNIDAD_DOCUMENTO"] == DBNull.Value
						? 0
						: Convert.ToInt32(reader["CORR_UNIDAD_DOCUMENTO"]);
				}
				reader.Close();

				objResultado.Data = acciones;
				objResultado.Result = true;
				objResultado.RowsAffected = 1;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		// Qué hace: Define el origen y filtro de movimientos pendientes visibles para JU, JI, Creador o notificación pendiente.
		private const string _PendienteCte = @"
;WITH THRaices AS (
	SELECT U.CORR_EMPRESA, U.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = @CORR_EMPRESA
	  AND U.ACTIVO = CONVERT(BIT, 1)
	  AND (
			LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'1010101'
		 OR U.NOMBRE_UNIDAD LIKE N'%Departamento de Talento Humano%'
	  )
),
THAmbito AS (
	SELECT CORR_EMPRESA, CORR_UNIDAD
	FROM THRaices
	UNION ALL
	SELECT H.CORR_EMPRESA, H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN THAmbito AS P
		ON P.CORR_EMPRESA = H.CORR_EMPRESA
	   AND P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
),
UsuarioUnidades AS (
	SELECT DISTINCT EP_U.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	OUTER APPLY (
		SELECT TOP (1) EP0.CORR_UNIDAD
		FROM dbo.GEN_EMPLEADO_PUESTO AS EP0
		WHERE EP0.CORR_EMPRESA = E_U.CORR_EMPRESA
		  AND EP0.CORR_EMPLEADO = E_U.CORR_EMPLEADO
		ORDER BY EP0.FECHA_INGRESO DESC, EP0.FECHA_CREA DESC, EP0.CORR_PUESTO DESC
	) AS EP_U
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
	  AND EP_U.CORR_UNIDAD IS NOT NULL
	UNION
	SELECT DISTINCT JU.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		ON JU.CORR_EMPRESA = E_U.CORR_EMPRESA
	   AND JU.CORR_EMPLEADO = E_U.CORR_EMPLEADO
	   AND JU.ACTIVO = CONVERT(BIT, 1)
	   AND (JU.FECHA_FIN IS NULL OR JU.FECHA_FIN >= CAST(GETDATE() AS DATE))
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
),
UsuarioAmbito AS (
	SELECT CORR_UNIDAD FROM UsuarioUnidades
	UNION ALL
	SELECT H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN UsuarioAmbito AS P
		ON P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
)
";

		// Qué hace: Define la cláusula FROM y WHERE para movimientos pendientes del actor.
		// Cómo lo hace: TH ve todos; no-TH solo ve movimientos de su unidad o unidades hijas/descendientes.
		private const string _PendienteFrom = @"
FROM dbo.SC_MOVIMIENTO_PERSONAL AS M
LEFT JOIN dbo.SEG_USUARIO AS U
	ON U.LOGIN_SISTEMA = M.USUARIO_CREA
LEFT JOIN dbo.SEG_FLUJO_INSTANCIA AS I
	ON I.CORR_EMPRESA = M.CORR_EMPRESA
   AND I.CORR_DOCUMENTO = M.CORR_MOVIMIENTO_PERSONAL
   AND I.ACTIVO = 1
   AND EXISTS (
		SELECT 1
		FROM dbo.SEG_FLUJO_TIPO_DOCUMENTO AS TD
		WHERE TD.CORR_EMPRESA = I.CORR_EMPRESA
		  AND TD.CORR_TIPO_DOCUMENTO = I.CORR_TIPO_DOCUMENTO
		  AND TD.CODIGO_OPCION = N'SC_MOVIMIENTO_PERSONAL'
		  AND TD.ACTIVO = 1
   )
OUTER APPLY (
	SELECT TOP (1)
		NF.CORR_NOTIFICACION,
		NF.MENSAJE,
		NF.FECHA_ENVIO
	FROM dbo.SEG_FLUJO_NOTIFICACION AS NF
	WHERE NF.CORR_EMPRESA = I.CORR_EMPRESA
	  AND NF.CORR_INSTANCIA = I.CORR_INSTANCIA
	  AND NF.LOGIN_SISTEMA_DESTINO = @LOGIN_SISTEMA
	  AND ISNULL(NF.PROCESADO, 0) = 0
	ORDER BY NF.FECHA_ENVIO DESC, NF.CORR_NOTIFICACION DESC
) AS N
WHERE M.CORR_EMPRESA = @CORR_EMPRESA
  AND ISNULL(M.ESTADO_MOVIMIENTO, N'') NOT IN (N'AP', N'AN', N'RE', N'CE')
  AND NULLIF(LTRIM(RTRIM(ISNULL(M.USUARIO_CONFIRMA, N''))), N'') IS NULL
  AND (
		ISNULL(M.ORIGEN_MOVIMIENTO, N'') <> N'DIRECTO'
		OR (
			M.ESTADO_MOVIMIENTO = N'SO'
			AND I.CORR_INSTANCIA IS NOT NULL
			AND N.CORR_NOTIFICACION IS NOT NULL
		)
  )
  AND NOT EXISTS (
		SELECT 1
		FROM dbo.SEG_FLUJO_NOTIFICACION AS NFP
		INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU_TH
			ON LTRIM(RTRIM(PU_TH.LOGIN_SISTEMA)) = LTRIM(RTRIM(NFP.LOGIN_SISTEMA_DESTINO))
		INNER JOIN dbo.GEN_EMPLEADO AS GE_TH
			ON GE_TH.CORR_EMPRESA = M.CORR_EMPRESA
		   AND GE_TH.CORR_PERSONA = PU_TH.CORR_PERSONA
		   AND ISNULL(GE_TH.ACTIVO_EMPLEADO, 0) = 1
		INNER JOIN dbo.GEN_EMPLEADO_PUESTO AS EP_TH
			ON EP_TH.CORR_EMPRESA = GE_TH.CORR_EMPRESA
		   AND EP_TH.CORR_EMPLEADO = GE_TH.CORR_EMPLEADO
		INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U_TH
			ON U_TH.CORR_EMPRESA = M.CORR_EMPRESA
		   AND U_TH.CORR_UNIDAD = EP_TH.CORR_UNIDAD
		LEFT JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U_PADRE_TH
			ON U_PADRE_TH.CORR_EMPRESA = U_TH.CORR_EMPRESA
		   AND U_PADRE_TH.CORR_UNIDAD = U_TH.CORR_UNIDAD_PADRE
		WHERE NFP.CORR_EMPRESA = I.CORR_EMPRESA
		  AND NFP.CORR_INSTANCIA = I.CORR_INSTANCIA
		  AND ISNULL(NFP.PROCESADO, 0) = 1
		  AND (
				UPPER(ISNULL(U_TH.NOMBRE_UNIDAD, N'')) LIKE N'%TH%'
				OR UPPER(ISNULL(U_TH.NOMBRE_UNIDAD, N'')) LIKE N'%TALENTO HUMANO%'
				OR UPPER(ISNULL(U_PADRE_TH.NOMBRE_UNIDAD, N'')) LIKE N'%TH%'
				OR UPPER(ISNULL(U_PADRE_TH.NOMBRE_UNIDAD, N'')) LIKE N'%TALENTO HUMANO%'
		  )
  )
  AND (
		EXISTS (
			SELECT 1
			FROM UsuarioUnidades AS UU
			INNER JOIN THAmbito AS TH
				ON TH.CORR_EMPRESA = @CORR_EMPRESA
			   AND TH.CORR_UNIDAD = UU.CORR_UNIDAD
		)
		OR N.CORR_NOTIFICACION IS NOT NULL
		OR LTRIM(RTRIM(ISNULL(M.USUARIO_CREA, N''))) = @LOGIN_SISTEMA
		OR M.CORR_UNIDAD_PROPUESTA IN (SELECT CORR_UNIDAD FROM UsuarioAmbito)
		OR M.CORR_UNIDAD_ACTUAL IN (SELECT CORR_UNIDAD FROM UsuarioAmbito)
		OR I.CORR_UNIDAD_DOCUMENTO IN (SELECT CORR_UNIDAD FROM UsuarioAmbito)
  )";

		public async Task<int> CountPendientesActorAsync(int corrEmpresa, string login)
		{
			var total = 0;
			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
					new() { ParameterName = "LOGIN_SISTEMA", Value = login ?? string.Empty, DbType = DbType.String },
				};
				var reader = await objData.GetDataReader(
					CommandType.Text,
					_PendienteCte + "SELECT COUNT(1) AS TOTAL_ROWS " + _PendienteFrom,
					p);
				if (reader.Read())
				{
					total = Convert.ToInt32(reader["TOTAL_ROWS"]);
				}
				reader.Close();
			}
			finally
			{
				objData.objConnection.Close();
			}

			return total;
		}

		public async Task<CResult> GetPendientesActorAsync(List<CParameter> xWhere)
		{
			var objResultado = new CResult();
			try
			{
				var paging = CPagingParameters.Parse(xWhere, 200);
				var corrEmpresa = 0;
				var login = "";
				var corrUnidad = 0;
				DateTime? fechaDesde = null;
				DateTime? fechaHasta = null;
				var busqueda = "";
				foreach (var item in xWhere ?? new List<CParameter>())
				{
					var name = (item.ParameterName ?? "").Trim().TrimStart('@');
					if (name.Equals("CORR_EMPRESA", StringComparison.OrdinalIgnoreCase) && item.Value != null)
						corrEmpresa = Convert.ToInt32(item.Value);
					else if (name.Equals("LOGIN_SISTEMA", StringComparison.OrdinalIgnoreCase))
						login = item.Value?.ToString() ?? "";
					else if (name.Equals("CORR_UNIDAD", StringComparison.OrdinalIgnoreCase) && item.Value != null && item.Value != DBNull.Value)
						corrUnidad = Convert.ToInt32(item.Value);
					else if (name.Equals("FECHA_DESDE", StringComparison.OrdinalIgnoreCase) && item.Value is DateTime d1)
						fechaDesde = d1.Date;
					else if (name.Equals("FECHA_HASTA", StringComparison.OrdinalIgnoreCase) && item.Value is DateTime d2)
						fechaHasta = d2.Date;
					else if (name.Equals("BUSQUEDA", StringComparison.OrdinalIgnoreCase))
						busqueda = item.Value?.ToString() ?? "";
				}

				var extra = "";
				var parameters = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
					new() { ParameterName = "LOGIN_SISTEMA", Value = login, DbType = DbType.String },
				};
				if (corrUnidad > 0)
				{
					extra += " AND ISNULL(I.CORR_UNIDAD_DOCUMENTO, M.CORR_UNIDAD_PROPUESTA) = @CORR_UNIDAD";
					parameters.Add(new CParameter { ParameterName = "CORR_UNIDAD", Value = corrUnidad, DbType = DbType.Int32 });
				}
				if (fechaDesde.HasValue)
				{
					extra += " AND M.FECHA_ELABORACION >= @FECHA_DESDE";
					parameters.Add(new CParameter { ParameterName = "FECHA_DESDE", Value = fechaDesde.Value, DbType = DbType.Date });
				}
				if (fechaHasta.HasValue)
				{
					extra += " AND M.FECHA_ELABORACION <= @FECHA_HASTA";
					parameters.Add(new CParameter { ParameterName = "FECHA_HASTA", Value = fechaHasta.Value, DbType = DbType.Date });
				}
				if (!string.IsNullOrWhiteSpace(busqueda))
				{
					extra += @" AND (
						CAST(M.CORR_MOVIMIENTO_PERSONAL AS VARCHAR(30)) LIKE @BUSQUEDA
						OR M.NOMBRE_COMPLETO LIKE @BUSQUEDA
						OR M.NOMBRE_PUESTO_PROPUESTO LIKE @BUSQUEDA
						OR M.NOMBRE_UNIDAD_PROPUESTA LIKE @BUSQUEDA
						OR M.USUARIO_CREA LIKE @BUSQUEDA
					)";
					parameters.Add(new CParameter { ParameterName = "BUSQUEDA", Value = "%" + busqueda.Trim() + "%", DbType = DbType.String });
				}

				var sort = (paging.SortField ?? "FECHA_NOTIFICACION").ToUpperInvariant();
				var sortSql = sort switch
				{
					"CORR_MOVIMIENTO_PERSONAL" => "M.CORR_MOVIMIENTO_PERSONAL",
					"NOMBRE_COMPLETO" => "M.NOMBRE_COMPLETO",
					"FECHA_ELABORACION" => "M.FECHA_ELABORACION",
					_ => "N.FECHA_ENVIO",
				};
				var dir = paging.SortDesc ? "DESC" : "ASC";

				var countReader = await objData.GetDataReader(
					CommandType.Text,
					_PendienteCte + "SELECT COUNT(1) AS TOTAL_ROWS " + _PendienteFrom + extra,
					parameters);
				var total = 0;
				if (countReader.Read())
				{
					total = Convert.ToInt32(countReader["TOTAL_ROWS"]);
				}
				countReader.Close();

				var dataSql = _PendienteCte + @"
SELECT
	M.CORR_EMPRESA,
	M.CORR_MOVIMIENTO_PERSONAL,
	M.FECHA_ELABORACION,
	M.ORIGEN_MOVIMIENTO,
	M.FECHA_EFECTIVA,
	M.TIPO_MOVIMIENTO,
	CASE M.TIPO_MOVIMIENTO WHEN 'ASCENSO' THEN N'Ascenso' WHEN 'TRASLADO' THEN N'Traslado' ELSE M.TIPO_MOVIMIENTO END AS NOMBRE_TIPO_MOVIMIENTO,
	M.ESTADO_MOVIMIENTO,
	M.NOMBRE_COMPLETO,
	M.NOMBRE_UNIDAD_ACTUAL,
	M.NOMBRE_PUESTO_ACTUAL,
	M.SALARIO_ACTUAL,
	M.NOMBRE_PUESTO_PROPUESTO,
	M.NOMBRE_UNIDAD_PROPUESTA,
	M.CORR_UNIDAD_PROPUESTA,
	M.SALARIO_PROPUESTO,
	M.NOMBRE_MODALIDAD_PROPUESTA,
	M.HORARIO_PROPUESTO,
	M.JUSTIFICACION,
	M.USUARIO_CREA,
	CAST(ISNULL(U.NOMBRE_USUARIO, M.USUARIO_CREA) AS NVARCHAR(120)) AS NOMBRE_SOLICITANTE,
	I.CORR_INSTANCIA,
	N.CORR_NOTIFICACION,
	N.MENSAJE AS MENSAJE_NOTIFICACION,
	N.FECHA_ENVIO AS FECHA_NOTIFICACION,
	I.CORR_UNIDAD_DOCUMENTO
" + _PendienteFrom + extra + $" ORDER BY {sortSql} {dir}";

				if (!paging.ReturnAll)
				{
					dataSql += " OFFSET @OFFSET ROWS FETCH NEXT @PAGE_SIZE ROWS ONLY";
					parameters.Add(new CParameter { ParameterName = "OFFSET", Value = paging.Offset, DbType = DbType.Int32 });
					parameters.Add(new CParameter { ParameterName = "PAGE_SIZE", Value = paging.PageSize, DbType = DbType.Int32 });
				}

				var reader = await objData.GetDataReader(CommandType.Text, dataSql, parameters);
				var rows = new List<SC_MOVIMIENTO_PERSONAL_PENDIENTEView>().FromDataReader(reader).ToList();
				reader.Close();

				objResultado.Data = rows;
				objResultado.Result = true;
				objResultado.RowsAffected = total;
				objResultado.ErrorCode = 0;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		// Qué hace: ejecuta el SP dbo.PRAL_MTTO_SC_CONTRATAR_CANDIDATO_A_EMPLEADO para contratar al candidato.
		// Cómo lo hace: envía los parámetros al SP, valida resultado y relee la fila en V_SC_MOVIMIENTO_PERSONAL.
		public async Task<CResult> ContratarEmpleadoAsync(SC_MOVIMIENTO_PERSONALParam Data, string vLOGIN_SISTEMA, string vESTACION)
		{
			const string spName = "dbo.PRAL_MTTO_SC_CONTRATAR_CANDIDATO_A_EMPLEADO";
			var objResultado = new CResult();

			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "@CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = DbType.Int32 },
					new() { ParameterName = "@CORR_MOVIMIENTO_PERSONAL", Value = Data.CORR_MOVIMIENTO_PERSONAL, DbType = DbType.Int32 },
					new() { ParameterName = "@SYS_LOGIN_USUARIO", Value = vLOGIN_SISTEMA ?? string.Empty, DbType = DbType.String },
					new() { ParameterName = "@SYS_ESTACION", Value = vESTACION ?? string.Empty, DbType = DbType.String },
					new() { ParameterName = "@CORR_EMPLEADO", Value = 0, DbType = DbType.Int32, Direction = ParameterDirection.Output },
					new() { ParameterName = "@CORR_PERSONA", Value = 0L, DbType = DbType.Int64, Direction = ParameterDirection.Output },
					new() { ParameterName = "@SYS_FILAS_AFECTADAS", Value = 0, DbType = DbType.Int32, Direction = ParameterDirection.Output },
					new() { ParameterName = "@SYS_NUMERO_ERROR", Value = 0m, DbType = DbType.Decimal, Direction = ParameterDirection.Output },
					new() { ParameterName = "@SYS_MENSAJE_ERROR", Value = string.Empty, DbType = DbType.String, Direction = ParameterDirection.Output, Size = 4000 },
				};

				await objData.ExecCmd(CommandType.StoredProcedure, spName, true, p);

				var numError = Convert.ToInt64(objData.objCommand.Parameters["@SYS_NUMERO_ERROR"].Value ?? 0);
				var mensajeError = objData.objCommand.Parameters["@SYS_MENSAJE_ERROR"].Value?.ToString();

				if (numError != 0 || !string.IsNullOrWhiteSpace(mensajeError))
				{
					objResultado.Data = null;
					objResultado.Result = false;
					objResultado.RowsAffected = 0;
					objResultado.CodeHelper = Data.CORR_MOVIMIENTO_PERSONAL;
					objResultado.ErrorCode = (int)numError;
					objResultado.ErrorMessage = mensajeError ?? "Error al contratar el candidato.";
					objResultado.ErrorSource = spName;
					return objResultado;
				}

				var corrEmpleado = Convert.ToInt32(objData.objCommand.Parameters["@CORR_EMPLEADO"].Value ?? 0);

				var keyWhere = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = DbType.Int32 },
					new() { ParameterName = "CORR_MOVIMIENTO_PERSONAL", Value = Data.CORR_MOVIMIENTO_PERSONAL, DbType = DbType.Int32 },
				};

				var readerGet = await objData.GetDataReader("V_" + _TableName, keyWhere);
				var response = new List<SC_MOVIMIENTO_PERSONALView>().FromDataReader(readerGet).FirstOrDefault();
				readerGet.Close();

				if (corrEmpleado > 0)
				{
					await ActualizarExpedienteAContratadoAsync(Data.CORR_EMPRESA, Data.CORR_MOVIMIENTO_PERSONAL, vLOGIN_SISTEMA, vESTACION);
					await ActualizarEstadoRequisicionPostContratacionAsync(Data.CORR_EMPRESA, Data.CORR_MOVIMIENTO_PERSONAL, vLOGIN_SISTEMA, vESTACION);
				}

				objResultado.Data = response;
				objResultado.Result = response != null;
				objResultado.RowsAffected = 1;
				objResultado.CodeHelper = corrEmpleado;
				objResultado.ErrorCode = 0;
				objResultado.ErrorMessage = string.Empty;
			}
			catch (Exception e)
			{
				SetError(objResultado, e);
			}
			finally
			{
				objData.objConnection.Close();
			}

			return objResultado;
		}

		// Qué hace: Actualiza la requisición vinculada a Parcial Cubierta (10) o Cerrada (11) tras la contratación del empleado.
		// Cómo lo hace: Cuenta plazas cubiertas en tiempo real; si alcanza el total de plazas la cierra (11), si quedan vacantes la pasa a Parcial Cubierta (10).
		private async Task ActualizarEstadoRequisicionPostContratacionAsync(
			int corrEmpresa,
			int corrMovimiento,
			string login,
			string estacion)
		{
			if (corrMovimiento <= 0) return;

			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "@CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
					new() { ParameterName = "@CORR_MOVIMIENTO_PERSONAL", Value = corrMovimiento, DbType = DbType.Int32 },
					new() { ParameterName = "@USUARIO_ACTU", Value = login ?? string.Empty, DbType = DbType.String },
					new() { ParameterName = "@ESTACION_ACTU", Value = estacion ?? string.Empty, DbType = DbType.String },
				};

				const string updateReqSql = @"
UPDATE R
SET R.CORR_ESTADO_REQUISICION = CASE
        WHEN CUBIERTAS.TOTAL >= ISNULL(R.CANTIDAD_PLAZAS, 1) THEN 11
        ELSE 10
    END,
    R.FECHA_CIERRE = CASE 
        WHEN CUBIERTAS.TOTAL >= ISNULL(R.CANTIDAD_PLAZAS, 1) THEN GETDATE() 
        ELSE R.FECHA_CIERRE 
    END,
    R.USUARIO_ACTU = @USUARIO_ACTU,
    R.ESTACION_ACTU = @ESTACION_ACTU,
    R.FECHA_ACTU = GETDATE()
FROM dbo.SC_REQUISICION_PERSONAL R
INNER JOIN dbo.SC_MOVIMIENTO_REQUISICION MR
    ON MR.CORR_EMPRESA = R.CORR_EMPRESA
   AND MR.CORR_REQUISICION_PERSONAL = R.CORR_REQUISICION_PERSONAL
CROSS APPLY (
    SELECT COUNT(DISTINCT EC.CORR_EXPEDIENTE_CANDIDATO) AS TOTAL
    FROM dbo.SC_SOLICITUD_REQUISICION AS SR
    INNER JOIN dbo.SC_EXPEDIENTE_SOLICITUD AS ES
        ON ES.CORR_EMPRESA = SR.CORR_EMPRESA
       AND ES.CORR_SOLICITUD_EMPLEO = SR.CORR_SOLICITUD_EMPLEO
    INNER JOIN dbo.SC_EXPEDIENTE_CANDIDATO AS EC
        ON EC.CORR_EMPRESA = ES.CORR_EMPRESA
       AND EC.CORR_EXPEDIENTE_CANDIDATO = ES.CORR_EXPEDIENTE_CANDIDATO
    LEFT JOIN dbo.SC_REQUISICION_CANDIDATO AS RC
        ON RC.CORR_EMPRESA = SR.CORR_EMPRESA
       AND RC.CORR_REQUISICION_PERSONAL = SR.CORR_REQUISICION_PERSONAL
       AND RC.CORR_EXPEDIENTE_CANDIDATO = EC.CORR_EXPEDIENTE_CANDIDATO
       AND RC.CORR_SOLICITUD_EMPLEO = SR.CORR_SOLICITUD_EMPLEO
    WHERE SR.CORR_EMPRESA = R.CORR_EMPRESA
      AND SR.CORR_REQUISICION_PERSONAL = R.CORR_REQUISICION_PERSONAL
      AND (RC.ESTADO_DECISION = 'APLICA' OR EC.CORR_ESTADO_EXPEDIENTE = 5)
      AND EC.ACTIVO = 1
) AS CUBIERTAS
WHERE MR.CORR_EMPRESA = @CORR_EMPRESA
  AND MR.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL;";

				await objData.ExecCmd(CommandType.Text, updateReqSql, true, p);
			}
			catch (Exception)
			{
				// Log o supresión controlada para no interrumpir la transacción del movimiento
			}
		}

		// Qué hace: Actualiza el estado del expediente a 5 (Contratado) para el candidato vinculado al movimiento.
		// Cómo lo hace: Invoca ActualizarEstadoExpedientePorMovimientoAsync con estado 5.
		private async Task ActualizarExpedienteAContratadoAsync(
			int corrEmpresa,
			int corrMovimiento,
			string login,
			string estacion)
		{
			await ActualizarEstadoExpedientePorMovimientoAsync(corrEmpresa, corrMovimiento, 5, login, estacion);
		}

		// Qué hace: Actualiza el estado del expediente para el candidato vinculado al movimiento de personal.
		// Cómo lo hace: Enlaza SC_MOVIMIENTO_REQUISICION con SC_REQUISICION_CANDIDATO y actualiza CORR_ESTADO_EXPEDIENTE en dbo.SC_EXPEDIENTE_CANDIDATO.
		private async Task ActualizarEstadoExpedientePorMovimientoAsync(
			int corrEmpresa,
			int corrMovimiento,
			int corrEstadoExpediente,
			string login,
			string estacion)
		{
			if (corrMovimiento <= 0)
			{
				return;
			}

			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "@CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
					new() { ParameterName = "@CORR_MOVIMIENTO_PERSONAL", Value = corrMovimiento, DbType = DbType.Int32 },
					new() { ParameterName = "@CORR_ESTADO_EXPEDIENTE", Value = corrEstadoExpediente, DbType = DbType.Int32 },
					new() { ParameterName = "@USUARIO_ACTU", Value = login ?? string.Empty, DbType = DbType.String },
					new() { ParameterName = "@ESTACION_ACTU", Value = estacion ?? string.Empty, DbType = DbType.String },
				};

				const string updateExpSql = @"
UPDATE E
SET E.CORR_ESTADO_EXPEDIENTE = @CORR_ESTADO_EXPEDIENTE,
    E.USUARIO_ACTU = @USUARIO_ACTU,
    E.ESTACION_ACTU = @ESTACION_ACTU,
    E.FECHA_ACTU = GETDATE()
FROM dbo.SC_EXPEDIENTE_CANDIDATO AS E
INNER JOIN dbo.SC_REQUISICION_CANDIDATO AS RC
    ON RC.CORR_EMPRESA = E.CORR_EMPRESA
   AND RC.CORR_EXPEDIENTE_CANDIDATO = E.CORR_EXPEDIENTE_CANDIDATO
INNER JOIN dbo.SC_MOVIMIENTO_REQUISICION AS MR
    ON MR.CORR_EMPRESA = RC.CORR_EMPRESA
   AND MR.CORR_REQUISICION_PERSONAL = RC.CORR_REQUISICION_PERSONAL
   AND MR.CORR_REQUISICION_CANDIDATO = RC.CORR_REQUISICION_CANDIDATO
WHERE MR.CORR_EMPRESA = @CORR_EMPRESA
  AND MR.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL;";

				await objData.ExecCmd(CommandType.Text, updateExpSql, true, p);
			}
			catch
			{
				// No bloquea el flujo si ocurre un detalle con el expediente
			}
		}

		/// <summary>
		/// Contexto SEG_FLUJO (CODIGO_OPCION SC_MOVIMIENTO_PERSONAL) para SignalR post-Autoriza.
		/// </summary>
		public async Task<SC_MOVIMIENTO_FLUJO_NOTIF_DTO> GetContextoNotificacionFlujoAsync(
			int corrEmpresa,
			int corrMovimiento)
		{
			var dto = new SC_MOVIMIENTO_FLUJO_NOTIF_DTO
			{
				CORR_MOVIMIENTO_PERSONAL = corrMovimiento,
			};

			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = DbType.Int32 },
					new() { ParameterName = "CORR_MOVIMIENTO_PERSONAL", Value = corrMovimiento, DbType = DbType.Int32 },
				};

				// Qué hace: Filtra empleados activos según la jerarquía de unidades del organigrama.
				// Cómo lo hace: Si el usuario pertenece a Talento Humano (o sus hijas) ve todos; si no, solo los de su unidad o hijas.
				var reader = await objData.GetDataReader(CommandType.Text, @"
;WITH THRaices AS (
	SELECT U.CORR_EMPRESA, U.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
	WHERE U.CORR_EMPRESA = @CORR_EMPRESA
	  AND U.ACTIVO = CONVERT(BIT, 1)
	  AND (
			LTRIM(RTRIM(ISNULL(U.CODIGO_UNIDAD, N''))) = N'1010101'
		 OR U.NOMBRE_UNIDAD LIKE N'%Departamento de Talento Humano%'
	  )
),
THAmbito AS (
	SELECT CORR_EMPRESA, CORR_UNIDAD
	FROM THRaices
	UNION ALL
	SELECT H.CORR_EMPRESA, H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN THAmbito AS P
		ON P.CORR_EMPRESA = H.CORR_EMPRESA
	   AND P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
),
UsuarioUnidades AS (
	SELECT DISTINCT EP_U.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	OUTER APPLY (
		SELECT TOP (1) EP0.CORR_UNIDAD
		FROM dbo.GEN_EMPLEADO_PUESTO AS EP0
		WHERE EP0.CORR_EMPRESA = E_U.CORR_EMPRESA
		  AND EP0.CORR_EMPLEADO = E_U.CORR_EMPLEADO
		ORDER BY EP0.FECHA_INGRESO DESC, EP0.FECHA_CREA DESC, EP0.CORR_PUESTO DESC
	) AS EP_U
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
	  AND EP_U.CORR_UNIDAD IS NOT NULL
	UNION
	SELECT DISTINCT JU.CORR_UNIDAD
	FROM dbo.GEN_PERSONA_USUARIO AS PU
	INNER JOIN dbo.GEN_EMPLEADO AS E_U
		ON E_U.CORR_PERSONA = PU.CORR_PERSONA
	   AND E_U.CORR_EMPRESA = @CORR_EMPRESA
	   AND ISNULL(E_U.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS JU
		ON JU.CORR_EMPRESA = E_U.CORR_EMPRESA
	   AND JU.CORR_EMPLEADO = E_U.CORR_EMPLEADO
	   AND JU.ACTIVO = CONVERT(BIT, 1)
	   AND (JU.FECHA_FIN IS NULL OR JU.FECHA_FIN >= CAST(GETDATE() AS DATE))
	WHERE LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = LTRIM(RTRIM(ISNULL(@LOGIN_SISTEMA, N'')))
),
UsuarioAmbito AS (
	SELECT CORR_UNIDAD FROM UsuarioUnidades
	UNION ALL
	SELECT H.CORR_UNIDAD
	FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS H
	INNER JOIN UsuarioAmbito AS P
		ON P.CORR_UNIDAD = H.CORR_UNIDAD_PADRE
	WHERE H.CORR_EMPRESA = @CORR_EMPRESA
	  AND H.ACTIVO = CONVERT(BIT, 1)
)
SELECT TOP 1
	M.CORR_MOVIMIENTO_PERSONAL,
	TD.NOMBRE_TIPO,
	E.NOMBRE_ESTADO,
	E.DESCRIPCION AS DESCRIPCION_ESTADO,
	M.USUARIO_CREA AS LOGIN_CREADOR
FROM dbo.SC_MOVIMIENTO_PERSONAL AS M
INNER JOIN dbo.SEG_FLUJO_TIPO_DOCUMENTO AS TD
	ON TD.CORR_EMPRESA = M.CORR_EMPRESA
   AND TD.CODIGO_OPCION = N'SC_MOVIMIENTO_PERSONAL'
   AND TD.ACTIVO = 1
LEFT JOIN dbo.SEG_FLUJO_INSTANCIA AS I
	ON I.CORR_EMPRESA = M.CORR_EMPRESA
   AND I.CORR_TIPO_DOCUMENTO = TD.CORR_TIPO_DOCUMENTO
   AND I.CORR_DOCUMENTO = M.CORR_MOVIMIENTO_PERSONAL
   AND I.ACTIVO = 1
LEFT JOIN dbo.SEG_FLUJO_ESTADO AS E
	ON E.CORR_EMPRESA = I.CORR_EMPRESA
   AND E.CORR_ESTADO = I.CORR_ESTADO_ACTUAL
WHERE M.CORR_EMPRESA = @CORR_EMPRESA
  AND M.CORR_MOVIMIENTO_PERSONAL = @CORR_MOVIMIENTO_PERSONAL;", p);

				if (reader.Read())
				{
					if (reader["CORR_MOVIMIENTO_PERSONAL"] != DBNull.Value)
					{
						dto.CORR_MOVIMIENTO_PERSONAL = Convert.ToInt32(reader["CORR_MOVIMIENTO_PERSONAL"]);
					}
					dto.NOMBRE_TIPO = reader["NOMBRE_TIPO"]?.ToString()?.Trim();
					dto.NOMBRE_ESTADO = reader["NOMBRE_ESTADO"]?.ToString()?.Trim();
					dto.DESCRIPCION_ESTADO = reader["DESCRIPCION_ESTADO"]?.ToString()?.Trim();
					dto.LOGIN_CREADOR = reader["LOGIN_CREADOR"]?.ToString()?.Trim();
				}
				reader.Close();

				var readerDest = await objData.GetDataReader(CommandType.Text, @"
SELECT DISTINCT LTRIM(RTRIM(N.LOGIN_SISTEMA_DESTINO)) AS LOGIN_DESTINO
FROM dbo.SEG_FLUJO_INSTANCIA AS I
INNER JOIN dbo.SEG_FLUJO_TIPO_DOCUMENTO AS TD
	ON TD.CORR_EMPRESA = I.CORR_EMPRESA
   AND TD.CORR_TIPO_DOCUMENTO = I.CORR_TIPO_DOCUMENTO
   AND TD.CODIGO_OPCION = N'SC_MOVIMIENTO_PERSONAL'
   AND TD.ACTIVO = 1
INNER JOIN dbo.SEG_FLUJO_NOTIFICACION AS N
	ON N.CORR_EMPRESA = I.CORR_EMPRESA
   AND N.CORR_INSTANCIA = I.CORR_INSTANCIA
   AND N.CORR_PASO = I.CORR_PASO_ACTUAL
WHERE I.CORR_EMPRESA = @CORR_EMPRESA
  AND I.CORR_DOCUMENTO = @CORR_MOVIMIENTO_PERSONAL
  AND I.ACTIVO = 1
  AND ISNULL(N.PROCESADO, 0) = 0
  AND NULLIF(LTRIM(RTRIM(N.LOGIN_SISTEMA_DESTINO)), '') IS NOT NULL;", p);

				while (readerDest.Read())
				{
					var login = readerDest["LOGIN_DESTINO"]?.ToString()?.Trim();
					if (!string.IsNullOrWhiteSpace(login)
						&& !dto.LOGINS_PENDIENTES.Exists(x =>
							string.Equals(x, login, StringComparison.OrdinalIgnoreCase)))
					{
						dto.LOGINS_PENDIENTES.Add(login);
					}
				}
				readerDest.Close();
			}
			finally
			{
				objData.objConnection.Close();
			}

			return dto;
		}
	}
}
