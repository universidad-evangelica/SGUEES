using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using eFramework.Core;
using eFramework.Data;
using Microsoft.Extensions.Configuration;
using SGUEES.Models;

namespace SGUEES.Repositories
{
	public class SC_REQUISICION_CANDIDATORepository : BaseRepository<SC_REQUISICION_CANDIDATOTable>, ISC_REQUISICION_CANDIDATORepository
	{
		private const string _TableName = "SC_REQUISICION_CANDIDATO";
		private const string _ViewName = "V_SC_REQUISICION_CANDIDATO";
		private const string _ViewPostulacion = "V_SC_EXPEDIENTE_CANDIDATO_POSTULACION";
		private const string _ViewCandidatosReq = "V_SC_REQUISICION_PERSONAL_CANDIDATO";

		/// <summary>
		/// Estados de requisición que permiten decidir. Vacío = sin restricción.
		/// Cuando el flujo de aprobación esté listo, setear p.ej. new[] { 8 } (En Selección).
		/// </summary>
		private static readonly int[] EstadosRequisicionPermitidosDecision = Array.Empty<int>();

		public SC_REQUISICION_CANDIDATORepository(IConfiguration config)
			: base(
				config.GetConnectionString("defaultConnection"),
				config.GetSection("DbProvider:defaultProvider").Value)
		{
		}

		public Task<CResult> GetAllAsync(List<CParameter> xWhere) =>
			Task.FromResult(ValidationResult(1000, "Use GetPostulacionesExpedienteAsync o DecideAsync."));

		public async Task<CResult> GetAsync(List<CParameter> xWhere)
		{
			CResult objResultado = new();

			try
			{
				var reader = await objData.GetDataReader(_ViewName, xWhere);
				var response = new List<SC_REQUISICION_CANDIDATOView>().FromDataReader(reader).FirstOrDefault();
				reader?.Close();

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

		public async Task<CResult> PuedeDecidirCandidatoAsync(int corrEmpresa, int corrRequisicion, string login)
		{
			if (corrEmpresa <= 0 || corrRequisicion <= 0 || string.IsNullOrWhiteSpace(login))
			{
				return ValidationResult(1010, "No se pudo validar el usuario autorizado.");
			}

			var requisicion = await GetRequisicionAsync(corrEmpresa, corrRequisicion);
			if (requisicion == null)
			{
				return ValidationResult(1009, "No se encontró la requisición de personal.");
			}

			var puede = await PuedeDecidirCandidatoInternoAsync(
				corrEmpresa,
				corrRequisicion,
				requisicion,
				login.Trim());

			return puede
				? new CResult { Result = true, Data = true, ErrorCode = 0, RowsAffected = 1 }
				: new CResult { Result = false, Data = false, ErrorCode = 1010, RowsAffected = 0 };
		}

		private async Task<bool> PuedeDecidirCandidatoInternoAsync(
			int corrEmpresa,
			int corrRequisicion,
			SC_REQUISICION_PERSONALView requisicion,
			string login)
		{
			if (requisicion == null || string.IsNullOrWhiteSpace(login))
			{
				return false;
			}

			if (string.Equals(
				requisicion.USUARIO_CREA?.Trim(),
				login.Trim(),
				StringComparison.OrdinalIgnoreCase))
			{
				return true;
			}

			if (await EsJefeActivoDeUnidadAsync(corrEmpresa, requisicion.CORR_UNIDAD, login))
			{
				return true;
			}

			return await EsJefeActivoDeUnidadPadreAsync(corrEmpresa, requisicion.CORR_UNIDAD, login);
		}

		private async Task<bool> EsJefeActivoDeUnidadPadreAsync(int corrEmpresa, int corrUnidad, string login)
		{
			if (corrUnidad <= 0 || string.IsNullOrWhiteSpace(login))
			{
				return false;
			}

			var p = new List<CParameter>
			{
				new() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
				new() { ParameterName = "CORR_UNIDAD", Value = corrUnidad, DbType = System.Data.DbType.Int32 },
				new() { ParameterName = "LOGIN_SISTEMA", Value = login.Trim(), DbType = System.Data.DbType.String },
			};

			var reader = await objData.GetDataReader(System.Data.CommandType.Text, @"
SELECT TOP (1) 1 AS OK
FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES AS U
INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
	ON J.CORR_EMPRESA = U.CORR_EMPRESA
   AND J.CORR_UNIDAD = U.CORR_UNIDAD_PADRE
   AND J.ACTIVO = 1
   AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
INNER JOIN dbo.GEN_EMPLEADO AS GE
	ON GE.CORR_EMPRESA = J.CORR_EMPRESA
   AND GE.CORR_EMPLEADO = J.CORR_EMPLEADO
   AND ISNULL(GE.ACTIVO_EMPLEADO, 0) = 1
INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
	ON PU.CORR_PERSONA = GE.CORR_PERSONA
WHERE U.CORR_EMPRESA = @CORR_EMPRESA
  AND U.CORR_UNIDAD = @CORR_UNIDAD
  AND U.ACTIVO = 1
  AND LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = @LOGIN_SISTEMA;", p);

			var ok = reader.Read();
			reader?.Close();
			objData.objConnection.Close();
			return ok;
		}

		public Task<CResult> CreateAsync(SC_REQUISICION_CANDIDATOTable Data, string vLOGIN_SISTEMA, string vESTACION) =>
			DecideAsync(Data, vLOGIN_SISTEMA, vESTACION);

		public Task<CResult> UpdateAsync(SC_REQUISICION_CANDIDATOTable Data, string vLOGIN_SISTEMA, string vESTACION) =>
			Task.FromResult(ValidationResult(1001, "La decisión de jefatura no admite modificación."));

		public Task<CResult> DeleteAsync(SC_REQUISICION_CANDIDATOTable Data, string vLOGIN_SISTEMA, string vESTACION) =>
			Task.FromResult(ValidationResult(1002, "La decisión de jefatura no admite eliminación."));

		public async Task<CResult> GetPostulacionesExpedienteAsync(SC_REQUISICION_CANDIDATOParam xWhere)
		{
			CResult objResultado = new();

			if (xWhere == null || xWhere.CORR_EXPEDIENTE_CANDIDATO <= 0)
			{
				return ValidationResult(1003, "Debe indicar el expediente de candidato.");
			}

			try
			{
				var p = new List<CParameter>
				{
					new CParameter() { ParameterName = "CORR_EMPRESA", Value = xWhere.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
					new CParameter() { ParameterName = "CORR_EXPEDIENTE_CANDIDATO", Value = xWhere.CORR_EXPEDIENTE_CANDIDATO, DbType = System.Data.DbType.Int32 },
				};

				if (xWhere.CORR_SOLICITUD_EMPLEO > 0)
				{
					p.Add(new CParameter()
					{
						ParameterName = "CORR_SOLICITUD_EMPLEO",
						Value = xWhere.CORR_SOLICITUD_EMPLEO,
						DbType = System.Data.DbType.Int32,
					});
				}

				var reader = await objData.GetDataReader(_ViewPostulacion, p);
				var response = new List<SC_EXPEDIENTE_CANDIDATO_POSTULACIONView>()
					.FromDataReader(reader)
					.OrderBy(x => x.CORR_REQUISICION_PERSONAL)
					.ToList();
				reader?.Close();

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

		// Qué hace: Registra el dictamen de Aplica o No aplica para un candidato en selección.
		// Cómo lo hace: Valida los datos requeridos, valida jefatura si validarJefatura es true, inserta en SC_REQUISICION_CANDIDATO y si es APLICA genera el movimiento de personal.
		public async Task<CResult> DecideAsync(SC_REQUISICION_CANDIDATOTable Data, string vLOGIN_SISTEMA, string vESTACION, bool validarJefatura = true)
		{
			if (Data == null)
			{
				return ValidationResult(1004, "Datos de decisión inválidos.");
			}

			if (Data.CORR_REQUISICION_PERSONAL <= 0)
			{
				return ValidationResult(1005, "Debe indicar la requisición de personal.");
			}

			if (Data.CORR_SOLICITUD_EMPLEO <= 0)
			{
				return ValidationResult(1006, "Debe indicar la solicitud de empleo.");
			}

			if (Data.CORR_EXPEDIENTE_CANDIDATO <= 0)
			{
				return ValidationResult(1007, "Debe indicar el expediente de candidato.");
			}

			var estado = (Data.ESTADO_DECISION ?? string.Empty).Trim().ToUpperInvariant();
			if (estado != "APLICA" && estado != "NO_APLICA")
			{
				return ValidationResult(1008, "Estado de decisión inválido. Use APLICA o NO_APLICA.");
			}

			Data.ESTADO_DECISION = estado;
			Data.OBSERVACION_DECISION = string.IsNullOrWhiteSpace(Data.OBSERVACION_DECISION)
				? null
				: Data.OBSERVACION_DECISION.Trim();

			var requisicion = await GetRequisicionAsync(Data.CORR_EMPRESA, Data.CORR_REQUISICION_PERSONAL);
			if (requisicion == null)
			{
				return ValidationResult(1009, "No se encontró la requisición de personal.");
			}

			var login = (vLOGIN_SISTEMA ?? string.Empty).Trim();
			if (validarJefatura && !await PuedeDecidirCandidatoInternoAsync(
				Data.CORR_EMPRESA,
				Data.CORR_REQUISICION_PERSONAL,
				requisicion,
				login))
			{
				return ValidationResult(
					1010,
					"Solo el creador, el jefe inmediato o el jefe de unidad puede decidir Aplica / No aplica.");
			}

			if (EstadosRequisicionPermitidosDecision.Length > 0
				&& !EstadosRequisicionPermitidosDecision.Contains(requisicion.CORR_ESTADO_REQUISICION))
			{
				return ValidationResult(
					1011,
					$"La requisición no está en un estado permitido para decidir (estado actual: {requisicion.CORR_ESTADO_REQUISICION}).");
			}

			if (!await ExisteCandidatoEnProcesoAsync(
					Data.CORR_EMPRESA,
					Data.CORR_REQUISICION_PERSONAL,
					Data.CORR_SOLICITUD_EMPLEO,
					Data.CORR_EXPEDIENTE_CANDIDATO))
			{
				return ValidationResult(
					1012,
					"El candidato no está en proceso de selección para esta requisición / solicitud.");
			}

			if (await ExisteDecisionAsync(
					Data.CORR_EMPRESA,
					Data.CORR_REQUISICION_PERSONAL,
					Data.CORR_EXPEDIENTE_CANDIDATO))
			{
				return ValidationResult(1013, "Ya existe una decisión para este candidato en la requisición. No se puede modificar.");
			}

			var ahora = DateTime.Now;
			Data.FECHA_DECISION = ahora;
			Data.USUARIO_DECISION = login;
			Data.USUARIO_CREA = login;
			Data.ESTACION_CREA = vESTACION;
			Data.FECHA_CREA = ahora;
			Data.USUARIO_ACTU = login;
			Data.ESTACION_ACTU = vESTACION;
			Data.FECHA_ACTU = ahora;

			CResult objResultado = new();

			try
			{
				var p = new List<CParameter>
				{
					new CParameter() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
					new CParameter() { ParameterName = "CORR_REQUISICION_CANDIDATO", Value = Data.CORR_REQUISICION_CANDIDATO, DbType = System.Data.DbType.Int32, Direction = System.Data.ParameterDirection.InputOutput },
					new CParameter() { ParameterName = "CORR_REQUISICION_PERSONAL", Value = Data.CORR_REQUISICION_PERSONAL, DbType = System.Data.DbType.Int32 },
					new CParameter() { ParameterName = "CORR_SOLICITUD_EMPLEO", Value = Data.CORR_SOLICITUD_EMPLEO, DbType = System.Data.DbType.Int32 },
					new CParameter() { ParameterName = "CORR_EXPEDIENTE_CANDIDATO", Value = Data.CORR_EXPEDIENTE_CANDIDATO, DbType = System.Data.DbType.Int32 },
					new CParameter() { ParameterName = "ESTADO_DECISION", Value = Data.ESTADO_DECISION, DbType = System.Data.DbType.String },
					new CParameter() { ParameterName = "OBSERVACION_DECISION", Value = (object)Data.OBSERVACION_DECISION ?? DBNull.Value, DbType = System.Data.DbType.String },
					new CParameter() { ParameterName = "FECHA_DECISION", Value = Data.FECHA_DECISION, DbType = System.Data.DbType.DateTime },
					new CParameter() { ParameterName = "USUARIO_DECISION", Value = Data.USUARIO_DECISION, DbType = System.Data.DbType.String },
					new CParameter() { ParameterName = "USUARIO_CREA", Value = Data.USUARIO_CREA, DbType = System.Data.DbType.String },
					new CParameter() { ParameterName = "ESTACION_CREA", Value = Data.ESTACION_CREA, DbType = System.Data.DbType.String },
					new CParameter() { ParameterName = "FECHA_CREA", Value = Data.FECHA_CREA, DbType = System.Data.DbType.DateTime },
					new CParameter() { ParameterName = "USUARIO_ACTU", Value = Data.USUARIO_ACTU, DbType = System.Data.DbType.String },
					new CParameter() { ParameterName = "ESTACION_ACTU", Value = Data.ESTACION_ACTU, DbType = System.Data.DbType.String },
					new CParameter() { ParameterName = "FECHA_ACTU", Value = Data.FECHA_ACTU, DbType = System.Data.DbType.DateTime },
				};

				var pWhere = new List<CParameter>
				{
					new CParameter() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
				};

				var reader = await objData.Insert(_TableName, p, "CORR_REQUISICION_CANDIDATO", pWhere);
				var response = new List<SC_REQUISICION_CANDIDATOView>().FromDataReader(reader).FirstOrDefault();
				reader?.Close();

				if (response == null)
				{
					var corr = p.First(x => x.ParameterName == "CORR_REQUISICION_CANDIDATO").Value is int id
						? id
						: Data.CORR_REQUISICION_CANDIDATO;
					var reload = await GetAsync(new List<CParameter>
					{
						new CParameter() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
						new CParameter() { ParameterName = "CORR_REQUISICION_CANDIDATO", Value = corr, DbType = System.Data.DbType.Int32 },
					});
					response = reload.Data as SC_REQUISICION_CANDIDATOView;
				}

				if (string.Equals(Data.ESTADO_DECISION, "APLICA", StringComparison.OrdinalIgnoreCase))
				{
					var corrCandidato = response?.CORR_REQUISICION_CANDIDATO ?? 0;
					var mensajeMovimiento = await CrearMovimientoDesdeRequisicionAsync(
						Data.CORR_EMPRESA,
						Data.CORR_REQUISICION_PERSONAL,
						corrCandidato,
						login,
						vESTACION);

					if (!string.IsNullOrWhiteSpace(mensajeMovimiento))
					{
						await EliminarDecisionAsync(Data.CORR_EMPRESA, corrCandidato);
						return ValidationResult(1014, mensajeMovimiento);
					}

					// Qué hace: Pasa el estado del expediente a 3 (Seleccionado).
					// Cómo lo hace: Actualiza la columna CORR_ESTADO_EXPEDIENTE del candidato dictaminado.
					var corrExpediente = response?.CORR_EXPEDIENTE_CANDIDATO ?? Data.CORR_EXPEDIENTE_CANDIDATO;
					if (corrExpediente > 0)
					{
						await ActualizarEstadoExpedienteAsync(Data.CORR_EMPRESA, corrExpediente, 3, login, vESTACION);
					}

					// Qué hace: Pasa la requisición a En Contratación (9) al seleccionarse un candidato para movimiento personal.
					// Cómo lo hace: Actualiza CORR_ESTADO_REQUISICION = 9 en SC_REQUISICION_PERSONAL para la requisición indicada si estaba en estados 5..8.
					var pUpdateReqContratacion = new List<CParameter>
					{
						new() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
						new() { ParameterName = "CORR_REQUISICION_PERSONAL", Value = Data.CORR_REQUISICION_PERSONAL, DbType = System.Data.DbType.Int32 },
						new() { ParameterName = "USUARIO_ACTU", Value = login ?? string.Empty, DbType = System.Data.DbType.String },
						new() { ParameterName = "ESTACION_ACTU", Value = vESTACION ?? string.Empty, DbType = System.Data.DbType.String },
					};
					await objData.ExecCmd(System.Data.CommandType.Text, @"
UPDATE dbo.SC_REQUISICION_PERSONAL
SET CORR_ESTADO_REQUISICION = 9,
    USUARIO_ACTU = @USUARIO_ACTU,
    ESTACION_ACTU = @ESTACION_ACTU,
    FECHA_ACTU = GETDATE()
WHERE CORR_EMPRESA = @CORR_EMPRESA
  AND CORR_REQUISICION_PERSONAL = @CORR_REQUISICION_PERSONAL
  AND CORR_ESTADO_REQUISICION IN (5, 6, 7, 8);", true, pUpdateReqContratacion);
				}

				objResultado.Data = response;
				objResultado.Result = true;
				objResultado.RowsAffected = 1;
				objResultado.CodeHelper = response?.CORR_REQUISICION_CANDIDATO ?? 0;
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

		private async Task<SC_REQUISICION_PERSONALView> GetRequisicionAsync(int corrEmpresa, int corrRequisicion)
		{
			var p = new List<CParameter>
			{
				new CParameter() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
				new CParameter() { ParameterName = "CORR_REQUISICION_PERSONAL", Value = corrRequisicion, DbType = System.Data.DbType.Int32 },
			};

			var reader = await objData.GetDataReader("V_SC_REQUISICION_PERSONAL", p);
			var row = new List<SC_REQUISICION_PERSONALView>().FromDataReader(reader).FirstOrDefault();
			reader?.Close();
			objData.objConnection.Close();
			return row;
		}

		/// <summary>
		/// Jefe activo y vigente de la unidad solicitante (LOGIN_SISTEMA o LOGIN_SISTEMA_WEB).
		/// </summary>
		private async Task<bool> EsJefeActivoDeUnidadAsync(int corrEmpresa, int corrUnidad, string login)
		{
			if (corrUnidad <= 0 || string.IsNullOrWhiteSpace(login))
			{
				return false;
			}

			var p = new List<CParameter>
			{
				new() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
				new() { ParameterName = "CORR_UNIDAD", Value = corrUnidad, DbType = System.Data.DbType.Int32 },
				new() { ParameterName = "LOGIN_SISTEMA", Value = login.Trim(), DbType = System.Data.DbType.String },
			};

			var reader = await objData.GetDataReader(System.Data.CommandType.Text, @"
SELECT TOP (1) 1 AS OK
FROM dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
INNER JOIN dbo.GEN_EMPLEADO AS GE
	ON GE.CORR_EMPRESA = J.CORR_EMPRESA
   AND GE.CORR_EMPLEADO = J.CORR_EMPLEADO
INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
	ON PU.CORR_PERSONA = GE.CORR_PERSONA
WHERE J.CORR_EMPRESA = @CORR_EMPRESA
  AND J.CORR_UNIDAD = @CORR_UNIDAD
  AND J.ACTIVO = 1
  AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
  AND ISNULL(GE.ACTIVO_EMPLEADO, 0) = 1
  AND LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = @LOGIN_SISTEMA", p);

			var ok = reader.Read();
			reader?.Close();
			objData.objConnection.Close();
			return ok;
		}

		private async Task<bool> ExisteCandidatoEnProcesoAsync(
			int corrEmpresa,
			int corrRequisicion,
			int corrSolicitud,
			int corrExpediente)
		{
			var p = new List<CParameter>
			{
				new CParameter() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
				new CParameter() { ParameterName = "CORR_REQUISICION_PERSONAL", Value = corrRequisicion, DbType = System.Data.DbType.Int32 },
				new CParameter() { ParameterName = "CORR_SOLICITUD_EMPLEO", Value = corrSolicitud, DbType = System.Data.DbType.Int32 },
				new CParameter() { ParameterName = "CORR_EXPEDIENTE_CANDIDATO", Value = corrExpediente, DbType = System.Data.DbType.Int32 },
			};

			var reader = await objData.GetDataReader(_ViewCandidatosReq, p);
			var rows = new List<SC_REQUISICION_PERSONAL_CANDIDATOView>().FromDataReader(reader).ToList();
			reader?.Close();
			objData.objConnection.Close();
			return rows.Count > 0;
		}

		private async Task<bool> ExisteDecisionAsync(int corrEmpresa, int corrRequisicion, int corrExpediente)
		{
			var p = new List<CParameter>
			{
				new CParameter() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
				new CParameter() { ParameterName = "CORR_REQUISICION_PERSONAL", Value = corrRequisicion, DbType = System.Data.DbType.Int32 },
				new CParameter() { ParameterName = "CORR_EXPEDIENTE_CANDIDATO", Value = corrExpediente, DbType = System.Data.DbType.Int32 },
			};

			var reader = await objData.GetDataReader(_ViewName, p);
			var rows = new List<SC_REQUISICION_CANDIDATOView>().FromDataReader(reader).ToList();
			reader?.Close();
			objData.objConnection.Close();
			return rows.Count > 0;
		}

		/// <summary>
		/// Alta del movimiento (origen requisición) y de la puente. Vacío = correcto.
		/// </summary>
		private async Task<string> CrearMovimientoDesdeRequisicionAsync(
			int corrEmpresa,
			int corrRequisicion,
			int corrCandidato,
			string login,
			string estacion)
		{
			var p = new List<CParameter>
			{
				new() { ParameterName = "@CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
				new() { ParameterName = "@CORR_REQUISICION_PERSONAL", Value = corrRequisicion, DbType = System.Data.DbType.Int32 },
				new() { ParameterName = "@CORR_REQUISICION_CANDIDATO", Value = corrCandidato, DbType = System.Data.DbType.Int32 },
				new() { ParameterName = "@LOGIN_SISTEMA", Value = login ?? string.Empty, DbType = System.Data.DbType.String },
				new() { ParameterName = "@ESTACION", Value = estacion ?? string.Empty, DbType = System.Data.DbType.String },
				new() { ParameterName = "@CORR_MOVIMIENTO_PERSONAL", Value = 0, DbType = System.Data.DbType.Int32, Direction = System.Data.ParameterDirection.Output },
				new() { ParameterName = "@MENSAJE_ERROR", Value = string.Empty, DbType = System.Data.DbType.String, Direction = System.Data.ParameterDirection.Output, Size = 500 },
			};

			await objData.ExecCmd(
				System.Data.CommandType.StoredProcedure,
				"PRAL_MTTO_SC_MOVIMIENTO_DESDE_REQUISICION",
				true,
				p);

			return objData.objCommand.Parameters["@MENSAJE_ERROR"].Value?.ToString();
		}

		private async Task EliminarDecisionAsync(int corrEmpresa, int corrCandidato)
		{
			if (corrCandidato <= 0)
			{
				return;
			}

			var p = new List<CParameter>
			{
				new() { ParameterName = "@CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
				new() { ParameterName = "@CORR_REQUISICION_CANDIDATO", Value = corrCandidato, DbType = System.Data.DbType.Int32 },
			};

			await objData.ExecCmd(System.Data.CommandType.Text, @"
DELETE FROM dbo.SC_REQUISICION_CANDIDATO
WHERE CORR_EMPRESA = @CORR_EMPRESA
  AND CORR_REQUISICION_CANDIDATO = @CORR_REQUISICION_CANDIDATO", true, p);
		}

		// Qué hace: Actualiza el estado del expediente del candidato (3: Seleccionado, 2: Proceso de selección).
		// Cómo lo hace: Ejecuta un UPDATE puntual sobre dbo.SC_EXPEDIENTE_CANDIDATO con los parámetros recibidos.
		private async Task ActualizarEstadoExpedienteAsync(
			int corrEmpresa,
			int corrExpediente,
			int corrEstado,
			string login,
			string estacion)
		{
			if (corrExpediente <= 0)
			{
				return;
			}

			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "@CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
					new() { ParameterName = "@CORR_EXPEDIENTE_CANDIDATO", Value = corrExpediente, DbType = System.Data.DbType.Int32 },
					new() { ParameterName = "@CORR_ESTADO_EXPEDIENTE", Value = corrEstado, DbType = System.Data.DbType.Int32 },
					new() { ParameterName = "@USUARIO_ACTU", Value = login ?? string.Empty, DbType = System.Data.DbType.String },
					new() { ParameterName = "@ESTACION_ACTU", Value = estacion ?? string.Empty, DbType = System.Data.DbType.String },
				};

				await objData.ExecCmd(System.Data.CommandType.Text, @"
UPDATE dbo.SC_EXPEDIENTE_CANDIDATO
SET CORR_ESTADO_EXPEDIENTE = @CORR_ESTADO_EXPEDIENTE,
    USUARIO_ACTU = @USUARIO_ACTU,
    ESTACION_ACTU = @ESTACION_ACTU,
    FECHA_ACTU = GETDATE()
WHERE CORR_EMPRESA = @CORR_EMPRESA
  AND CORR_EXPEDIENTE_CANDIDATO = @CORR_EXPEDIENTE_CANDIDATO;", true, p);
			}
			catch
			{
				// No interrumpe la transacción principal si ocurre un error secundario en el expediente
			}
		}

		private static void SetError(CResult result, Exception ex)
		{
			result.Data = null;
			result.Result = false;
			result.ErrorCode = -1;
			result.ErrorMessage = ex.Message;
			result.ErrorSource = $"[{ex.Source}]";
		}

		private static CResult ValidationResult(int errorCode, string message)
		{
			return new CResult
			{
				Data = null,
				Result = false,
				ErrorCode = errorCode,
				ErrorMessage = message,
				ErrorSource = "[SC_REQUISICION_CANDIDATORepository]",
				RowsAffected = 0,
			};
		}

		/// <summary>
		/// Datos del dictamen + logins con menú SC_BANDEJA_TH (destinatarios TH).
		/// </summary>
		public async Task<SC_REQUISICION_CANDIDATO_ACCION_NOTIF_DTO> GetContextoNotificacionDictamenAsync(
			int corrEmpresa,
			int corrRequisicionPersonal,
			int corrExpedienteCandidato)
		{
			var dto = new SC_REQUISICION_CANDIDATO_ACCION_NOTIF_DTO
			{
				CORR_REQUISICION_PERSONAL = corrRequisicionPersonal,
				CORR_EXPEDIENTE_CANDIDATO = corrExpedienteCandidato,
			};

			try
			{
				var p = new List<CParameter>
				{
					new() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
					new() { ParameterName = "CORR_REQUISICION_PERSONAL", Value = corrRequisicionPersonal, DbType = System.Data.DbType.Int32 },
					new() { ParameterName = "CORR_EXPEDIENTE_CANDIDATO", Value = corrExpedienteCandidato, DbType = System.Data.DbType.Int32 },
				};

				var reader = await objData.GetDataReader(System.Data.CommandType.Text, @"
SELECT TOP 1
	RC.CORR_REQUISICION_PERSONAL,
	RC.CORR_EXPEDIENTE_CANDIDATO,
	RC.ESTADO_DECISION,
	RC.OBSERVACION_DECISION,
	CAST(ISNULL(EC.NOMBRE_PERSONA, S.NOMBRE) AS NVARCHAR(250)) AS NOMBRE_PERSONA,
	R.NOMBRE_PUESTO,
	R.NOMBRE_UNIDAD,
	ISNULL(MR.CORR_MOVIMIENTO_PERSONAL, 0) AS CORR_MOVIMIENTO_PERSONAL
FROM dbo.SC_REQUISICION_CANDIDATO AS RC
INNER JOIN dbo.V_SC_REQUISICION_PERSONAL AS R
	ON R.CORR_EMPRESA = RC.CORR_EMPRESA
   AND R.CORR_REQUISICION_PERSONAL = RC.CORR_REQUISICION_PERSONAL
LEFT JOIN dbo.SC_SOLICITUD_EMPLEO AS S
	ON S.CORR_EMPRESA = RC.CORR_EMPRESA
   AND S.CORR_SOLICITUD_EMPLEO = RC.CORR_SOLICITUD_EMPLEO
LEFT JOIN dbo.V_SC_EXPEDIENTE_CANDIDATO AS EC
	ON EC.CORR_EMPRESA = RC.CORR_EMPRESA
   AND EC.CORR_EXPEDIENTE_CANDIDATO = RC.CORR_EXPEDIENTE_CANDIDATO
LEFT JOIN dbo.SC_MOVIMIENTO_REQUISICION AS MR
	ON MR.CORR_EMPRESA = RC.CORR_EMPRESA
   AND MR.CORR_REQUISICION_PERSONAL = RC.CORR_REQUISICION_PERSONAL
   AND MR.CORR_REQUISICION_CANDIDATO = RC.CORR_REQUISICION_CANDIDATO
WHERE RC.CORR_EMPRESA = @CORR_EMPRESA
  AND RC.CORR_REQUISICION_PERSONAL = @CORR_REQUISICION_PERSONAL
  AND RC.CORR_EXPEDIENTE_CANDIDATO = @CORR_EXPEDIENTE_CANDIDATO;", p);

				if (reader.Read())
				{
					if (reader["CORR_REQUISICION_PERSONAL"] != DBNull.Value)
					{
						dto.CORR_REQUISICION_PERSONAL = Convert.ToInt32(reader["CORR_REQUISICION_PERSONAL"]);
					}
					if (reader["CORR_EXPEDIENTE_CANDIDATO"] != DBNull.Value)
					{
						dto.CORR_EXPEDIENTE_CANDIDATO = Convert.ToInt32(reader["CORR_EXPEDIENTE_CANDIDATO"]);
					}
					if (reader["CORR_MOVIMIENTO_PERSONAL"] != DBNull.Value)
					{
						dto.CORR_MOVIMIENTO_PERSONAL = Convert.ToInt32(reader["CORR_MOVIMIENTO_PERSONAL"]);
					}
					dto.ESTADO_DECISION = reader["ESTADO_DECISION"]?.ToString()?.Trim();
					dto.OBSERVACION_DECISION = reader["OBSERVACION_DECISION"]?.ToString()?.Trim();
					dto.NOMBRE_PERSONA = reader["NOMBRE_PERSONA"]?.ToString()?.Trim();
					dto.NOMBRE_PUESTO = reader["NOMBRE_PUESTO"]?.ToString()?.Trim();
					dto.NOMBRE_UNIDAD = reader["NOMBRE_UNIDAD"]?.ToString()?.Trim();
				}
				reader.Close();

				// Qué hace: Obtiene únicamente CREADOR y JU de la requisición (sin incluir todos los usuarios de SC_BANDEJA_TH).
				// Cómo lo hace: Consulta R.USUARIO_CREA y los jefes activos de la unidad en SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES.
				var readerTh = await objData.GetDataReader(System.Data.CommandType.Text, @"
SELECT DISTINCT LTRIM(RTRIM(X.LOGIN_DESTINO)) AS LOGIN_DESTINO, X.ROL
FROM (
	SELECT R.USUARIO_CREA AS LOGIN_DESTINO, N'CREADOR' AS ROL
	FROM dbo.SC_REQUISICION_PERSONAL AS R
	WHERE R.CORR_EMPRESA = @CORR_EMPRESA
	  AND R.CORR_REQUISICION_PERSONAL = @CORR_REQUISICION_PERSONAL

	UNION

	SELECT PU.LOGIN_SISTEMA AS LOGIN_DESTINO, N'JU' AS ROL
	FROM dbo.SC_REQUISICION_PERSONAL AS R
	INNER JOIN dbo.SC_ORGANIGRAMA_ESTRUCTURAL_JEFES_UNIDADES AS J
		ON J.CORR_EMPRESA = R.CORR_EMPRESA
	   AND J.CORR_UNIDAD = R.CORR_UNIDAD
	   AND J.ACTIVO = 1
	   AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
	INNER JOIN dbo.GEN_EMPLEADO AS GE
		ON GE.CORR_EMPRESA = J.CORR_EMPRESA
	   AND GE.CORR_EMPLEADO = J.CORR_EMPLEADO
	   AND ISNULL(GE.ACTIVO_EMPLEADO, 0) = 1
	INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
		ON PU.CORR_PERSONA = GE.CORR_PERSONA
	WHERE R.CORR_EMPRESA = @CORR_EMPRESA
	  AND R.CORR_REQUISICION_PERSONAL = @CORR_REQUISICION_PERSONAL
) AS X
WHERE NULLIF(LTRIM(RTRIM(X.LOGIN_DESTINO)), N'') IS NOT NULL;", p);

				while (readerTh.Read())
				{
					var login = readerTh["LOGIN_DESTINO"]?.ToString()?.Trim();
					if (string.IsNullOrWhiteSpace(login))
					{
						continue;
					}

					if (!dto.LOGINS_DESTINO.Exists(x =>
						string.Equals(x, login, StringComparison.OrdinalIgnoreCase)))
					{
						dto.LOGINS_DESTINO.Add(login);
					}

					var rol = readerTh["ROL"]?.ToString()?.Trim();
					if (string.Equals(rol, "CREADOR", StringComparison.OrdinalIgnoreCase)
						&& !dto.LOGINS_CREADOR.Exists(x => string.Equals(x, login, StringComparison.OrdinalIgnoreCase)))
					{
						dto.LOGINS_CREADOR.Add(login);
					}
					else if (string.Equals(rol, "JU", StringComparison.OrdinalIgnoreCase)
						&& !dto.LOGINS_JU.Exists(x => string.Equals(x, login, StringComparison.OrdinalIgnoreCase)))
					{
						dto.LOGINS_JU.Add(login);
					}
				}
				readerTh.Close();

				// Qué hace: Obtiene JI (jefe inmediato del creador) y observadores de la requisición.
				// Cómo lo hace: Resuelve la unidad del creador en UnidadJi y consulta SC_REQUISICION_OBSERVADORES activos.
				var readerExtra = await objData.GetDataReader(System.Data.CommandType.Text, @"
;WITH Req AS (
	SELECT TOP 1
		R.CORR_REQUISICION_PERSONAL,
		LTRIM(RTRIM(R.USUARIO_CREA)) AS LOGIN_CREADOR,
		R.CORR_EMPRESA
	FROM dbo.SC_REQUISICION_PERSONAL AS R
	WHERE R.CORR_EMPRESA = @CORR_EMPRESA
	  AND R.CORR_REQUISICION_PERSONAL = @CORR_REQUISICION_PERSONAL
),
UnidadCreador AS (
	SELECT TOP 1 EP.CORR_UNIDAD, UN.CORR_UNIDAD_PADRE
	FROM Req AS C
	INNER JOIN dbo.GEN_PERSONA_USUARIO AS PU
		ON LTRIM(RTRIM(PU.LOGIN_SISTEMA)) = C.LOGIN_CREADOR
	INNER JOIN dbo.GEN_EMPLEADO AS E
		ON E.CORR_PERSONA = PU.CORR_PERSONA
	   AND E.CORR_EMPRESA = C.CORR_EMPRESA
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
			INNER JOIN Req AS C
				ON UPPER(LTRIM(RTRIM(PU.LOGIN_SISTEMA))) = UPPER(C.LOGIN_CREADOR)
			WHERE J.CORR_EMPRESA = C.CORR_EMPRESA
			  AND J.CORR_UNIDAD = UC.CORR_UNIDAD
			  AND J.ACTIVO = 1
			  AND (J.FECHA_FIN IS NULL OR J.FECHA_FIN >= CAST(GETDATE() AS DATE))
		 )
		THEN UC.CORR_UNIDAD_PADRE
		ELSE UC.CORR_UNIDAD
	END AS CORR_UNIDAD,
	(SELECT TOP 1 CORR_EMPRESA FROM Req) AS CORR_EMPRESA
	FROM UnidadCreador AS UC
)
SELECT DISTINCT LTRIM(RTRIM(X.LOGIN_DESTINO)) AS LOGIN_DESTINO, X.ROL
FROM (
	SELECT PU.LOGIN_SISTEMA AS LOGIN_DESTINO, N'JI' AS ROL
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

	SELECT RO.LOGIN_SISTEMA AS LOGIN_DESTINO, N'OBSERVADOR' AS ROL
	FROM Req AS R
	INNER JOIN dbo.SC_REQUISICION_OBSERVADORES AS RO
		ON RO.CORR_EMPRESA = R.CORR_EMPRESA
	   AND RO.ACTIVO = 1
	   AND (
			(RO.TIPO_OBSERVADOR = N'DEFECTO' AND ISNULL(RO.CORR_REQUISICION_PERSONAL, 0) = 0)
			OR RO.CORR_REQUISICION_PERSONAL = R.CORR_REQUISICION_PERSONAL
	   )
) AS X
WHERE NULLIF(LTRIM(RTRIM(X.LOGIN_DESTINO)), N'') IS NOT NULL;", p);

				while (readerExtra.Read())
				{
					var login = readerExtra["LOGIN_DESTINO"]?.ToString()?.Trim();
					if (string.IsNullOrWhiteSpace(login))
					{
						continue;
					}

					var rol = readerExtra["ROL"]?.ToString()?.Trim();
					if (string.Equals(rol, "JI", StringComparison.OrdinalIgnoreCase)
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
				readerExtra.Close();
			}
			finally
			{
				objData.objConnection.Close();
			}

			return dto;
		}
	}
}
