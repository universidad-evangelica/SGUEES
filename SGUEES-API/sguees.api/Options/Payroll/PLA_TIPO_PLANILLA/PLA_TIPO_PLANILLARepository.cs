// Qué hace: persiste y consulta el catálogo PLA_TIPO_PLANILLA en SQL Server.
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
    public class PLA_TIPO_PLANILLARepository : BaseRepository<PLA_TIPO_PLANILLATable>, IPLA_TIPO_PLANILLARepository
    {
        private const string _TableName = "PLA_TIPO_PLANILLA";
        private const string _ViewName = "V_PLA_TIPO_PLANILLA";
        private const string _CampoPk = "CORR_TIPO_PLANILLA";

        public PLA_TIPO_PLANILLARepository(IConfiguration config) :
            base(config.GetConnectionString("defaultConnection"),
                config.GetSection("DbProvider:defaultProvider").Value)
        {
        }

        // Qué hace: lista los tipos de planilla de la empresa.
        // Cómo: lee V_PLA_TIPO_PLANILLA filtrando por CORR_EMPRESA y ordena por CORR_TIPO_PLANILLA.
        public async Task<CResult> GetAllAsync(List<CParameter> xWhere)
        {
            CResult objResultado = new();

            try
            {
                var dbWhere = xWhere
                    .Where(x => x.ParameterName == "CORR_EMPRESA")
                    .ToList();

                var reader = await objData.GetDataReader(_ViewName, dbWhere);
                var response = new List<PLA_TIPO_PLANILLAView>().FromDataReader(reader)
                    .OrderBy(x => x.CORR_TIPO_PLANILLA)
                    .ToList();

                reader.Close();
                reader = null;

                objResultado.Data = response;
                objResultado.Result = true;
                objResultado.RowsAffected = response.Count;
                objResultado.CodeHelper = 0;
                objResultado.ErrorCode = 0;
                objResultado.ErrorMessage = "";
                objResultado.ErrorSource = "";
            }
            catch (Exception e)
            {
                objResultado.Data = null;
                objResultado.Result = false;
                objResultado.CodeHelper = 0;
                objResultado.ErrorCode = -1;
                objResultado.ErrorMessage = e.Message;
                objResultado.ErrorSource += $"[{e.Source}]";
            }
            finally
            {
                objData.objConnection.Close();
            }

            return objResultado;
        }

        // Qué hace: obtiene un tipo de planilla por filtros.
        // Cómo: lee V_PLA_TIPO_PLANILLA con los parámetros recibidos en xWhere.
        public async Task<CResult> GetAsync(List<CParameter> xWhere)
        {
            CResult objResultado = new();

            try
            {
                var reader = await objData.GetDataReader(_ViewName, xWhere);
                var response = new List<PLA_TIPO_PLANILLAView>().FromDataReader(reader).FirstOrDefault();
                reader.Close();
                reader = null;

                objResultado.Data = response;
                objResultado.Result = true;
                objResultado.RowsAffected = response == null ? 0 : 1;
                objResultado.CodeHelper = response?.CORR_TIPO_PLANILLA ?? 0;
                objResultado.ErrorCode = 0;
                objResultado.ErrorMessage = "";
                objResultado.ErrorSource = "";
            }
            catch (Exception e)
            {
                objResultado.Data = null;
                objResultado.Result = false;
                objResultado.CodeHelper = 0;
                objResultado.ErrorCode = -1;
                objResultado.ErrorMessage = e.Message;
                objResultado.ErrorSource += $"[{e.Source}]";
            }
            finally
            {
                objData.objConnection.Close();
            }

            return objResultado;
        }

        // Qué hace: inserta un tipo de planilla nuevo.
        // Cómo: ejecuta Insert sobre PLA_TIPO_PLANILLA y devuelve la fila creada desde V_PLA_TIPO_PLANILLA.
        public async Task<CResult> CreateAsync(PLA_TIPO_PLANILLATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            CResult objResultado = new();

            try
            {
                var p = new List<CParameter>
                {
                    new CParameter() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "CORR_TIPO_PLANILLA", Value = Data.CORR_TIPO_PLANILLA, DbType = System.Data.DbType.Int32, Direction = System.Data.ParameterDirection.InputOutput },
                    new CParameter() { ParameterName = "NOMBRE_TIPO_PLANILLA", Value = Data.NOMBRE_TIPO_PLANILLA, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "DIAS_PAGO", Value = Data.DIAS_PAGO, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "USA_TURNOS", Value = Data.USA_TURNOS, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "CORR_TABLA_RETENCION", Value = Data.CORR_TABLA_RETENCION, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "CALCULO_MENSUAL", Value = (object)Data.CALCULO_MENSUAL ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "DIVISOR_SALARIO_MENSUAL", Value = Data.DIVISOR_SALARIO_MENSUAL, DbType = System.Data.DbType.Decimal },
                    new CParameter() { ParameterName = "CORR_CLASE_PARTIDA_PATRONAL", Value = Data.CORR_CLASE_PARTIDA_PATRONAL.HasValue && Data.CORR_CLASE_PARTIDA_PATRONAL.Value > 0 ? Data.CORR_CLASE_PARTIDA_PATRONAL.Value : DBNull.Value, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "ES_ADELANTO", Value = (object)Data.ES_ADELANTO ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "NOMBRE_REPORTE_PLANILLA", Value = (object)Data.NOMBRE_REPORTE_PLANILLA ?? DBNull.Value, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "NOMBRE_REPORTE_RECIBO", Value = (object)Data.NOMBRE_REPORTE_RECIBO ?? DBNull.Value, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "CLASE_PLANILLA", Value = (object)Data.CLASE_PLANILLA ?? DBNull.Value, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "INCLUIR_RESUMEN_PAGO", Value = (object)Data.INCLUIR_RESUMEN_PAGO ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "NOMBRE_REPORTE_PLANILLA2", Value = (object)Data.NOMBRE_REPORTE_PLANILLA2 ?? DBNull.Value, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "CALCULO_MENSUAL_AFP", Value = (object)Data.CALCULO_MENSUAL_AFP ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "CALCULO_MENSUAL_RENTA", Value = (object)Data.CALCULO_MENSUAL_RENTA ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "CALCULO_MENSUAL_SEGURO_SOCIAL", Value = (object)Data.CALCULO_MENSUAL_SEGURO_SOCIAL ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "NOMBRE_CORTO", Value = (object)Data.NOMBRE_CORTO ?? DBNull.Value, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "USUARIO_CREA", Value = Data.USUARIO_CREA, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "FECHA_CREA", Value = Data.FECHA_CREA, DbType = System.Data.DbType.DateTime },
                    new CParameter() { ParameterName = "ESTACION_CREA", Value = Data.ESTACION_CREA, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "USUARIO_ACTU", Value = Data.USUARIO_ACTU, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "FECHA_ACTU", Value = Data.FECHA_ACTU, DbType = System.Data.DbType.DateTime },
                    new CParameter() { ParameterName = "ESTACION_ACTU", Value = Data.ESTACION_ACTU, DbType = System.Data.DbType.String },
                };

                var pWhere = new List<CParameter>
                {
                    new CParameter() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
                };

                var reader = await objData.Insert(_TableName, p, _CampoPk, pWhere);
                var response = new List<PLA_TIPO_PLANILLAView>().FromDataReader(reader).FirstOrDefault();
                reader.Close();
                reader = null;

                objResultado.Data = response;
                objResultado.Result = true;
                objResultado.RowsAffected = 1;
                objResultado.CodeHelper = response?.CORR_TIPO_PLANILLA ?? 0;
                objResultado.ErrorCode = 0;
                objResultado.ErrorMessage = "";
                objResultado.ErrorSource = "";
            }
            catch (Exception e)
            {
                var duplicateKey = IsDuplicateKeyError(e);
                objResultado.Data = null;
                objResultado.Result = false;
                objResultado.CodeHelper = 0;
                objResultado.ErrorCode = duplicateKey ? 2627 : -1;
                objResultado.ErrorMessage = duplicateKey
                    ? "No se pudo guardar el registro porque otro usuario guardo un registro al mismo tiempo. Intente nuevamente."
                    : e.Message;
                objResultado.ErrorSource += $"[{e.Source}]";
            }
            finally
            {
                objData.objConnection.Close();
            }

            return objResultado;
        }

        // Qué hace: actualiza un tipo de planilla existente.
        // Cómo: ejecuta Update sobre PLA_TIPO_PLANILLA por CORR_EMPRESA y CORR_TIPO_PLANILLA, y devuelve la fila desde la vista.
        public async Task<CResult> UpdateAsync(PLA_TIPO_PLANILLATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            CResult objResultado = new();

            try
            {
                var p = new List<CParameter>
                {
                    new CParameter() { ParameterName = "NOMBRE_TIPO_PLANILLA", Value = Data.NOMBRE_TIPO_PLANILLA, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "DIAS_PAGO", Value = Data.DIAS_PAGO, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "USA_TURNOS", Value = Data.USA_TURNOS, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "CORR_TABLA_RETENCION", Value = Data.CORR_TABLA_RETENCION, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "CALCULO_MENSUAL", Value = (object)Data.CALCULO_MENSUAL ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "DIVISOR_SALARIO_MENSUAL", Value = Data.DIVISOR_SALARIO_MENSUAL, DbType = System.Data.DbType.Decimal },
                    new CParameter() { ParameterName = "CORR_CLASE_PARTIDA_PATRONAL", Value = Data.CORR_CLASE_PARTIDA_PATRONAL.HasValue && Data.CORR_CLASE_PARTIDA_PATRONAL.Value > 0 ? Data.CORR_CLASE_PARTIDA_PATRONAL.Value : DBNull.Value, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "ES_ADELANTO", Value = (object)Data.ES_ADELANTO ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "NOMBRE_REPORTE_PLANILLA", Value = (object)Data.NOMBRE_REPORTE_PLANILLA ?? DBNull.Value, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "NOMBRE_REPORTE_RECIBO", Value = (object)Data.NOMBRE_REPORTE_RECIBO ?? DBNull.Value, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "CLASE_PLANILLA", Value = (object)Data.CLASE_PLANILLA ?? DBNull.Value, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "INCLUIR_RESUMEN_PAGO", Value = (object)Data.INCLUIR_RESUMEN_PAGO ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "NOMBRE_REPORTE_PLANILLA2", Value = (object)Data.NOMBRE_REPORTE_PLANILLA2 ?? DBNull.Value, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "CALCULO_MENSUAL_AFP", Value = (object)Data.CALCULO_MENSUAL_AFP ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "CALCULO_MENSUAL_RENTA", Value = (object)Data.CALCULO_MENSUAL_RENTA ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "CALCULO_MENSUAL_SEGURO_SOCIAL", Value = (object)Data.CALCULO_MENSUAL_SEGURO_SOCIAL ?? DBNull.Value, DbType = System.Data.DbType.Boolean },
                    new CParameter() { ParameterName = "NOMBRE_CORTO", Value = (object)Data.NOMBRE_CORTO ?? DBNull.Value, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "USUARIO_ACTU", Value = Data.USUARIO_ACTU, DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "FECHA_ACTU", Value = Data.FECHA_ACTU, DbType = System.Data.DbType.DateTime },
                    new CParameter() { ParameterName = "ESTACION_ACTU", Value = Data.ESTACION_ACTU, DbType = System.Data.DbType.String },
                };

                var pWhere = new List<CParameter>
                {
                    new CParameter() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "CORR_TIPO_PLANILLA", Value = Data.CORR_TIPO_PLANILLA, DbType = System.Data.DbType.Int32 },
                };

                var reader = await objData.Update(_TableName, p, pWhere);
                var response = new List<PLA_TIPO_PLANILLAView>().FromDataReader(reader).FirstOrDefault();
                reader.Close();
                reader = null;

                objResultado.Data = response;
                objResultado.Result = true;
                objResultado.RowsAffected = response == null ? 0 : 1;
                objResultado.CodeHelper = response?.CORR_TIPO_PLANILLA ?? Data.CORR_TIPO_PLANILLA;
                objResultado.ErrorCode = 0;
                objResultado.ErrorMessage = "";
                objResultado.ErrorSource = "";
            }
            catch (Exception e)
            {
                var duplicateKey = IsDuplicateKeyError(e);
                objResultado.Data = null;
                objResultado.Result = false;
                objResultado.CodeHelper = 0;
                objResultado.ErrorCode = duplicateKey ? 2627 : -1;
                objResultado.ErrorMessage = duplicateKey
                    ? "No se pudo guardar el registro porque otro usuario guardo un registro al mismo tiempo. Intente nuevamente."
                    : e.Message;
                objResultado.ErrorSource += $"[{e.Source}]";
            }
            finally
            {
                objData.objConnection.Close();
            }

            return objResultado;
        }

        // Qué hace: elimina un tipo de planilla.
        // Cómo: ejecuta Delete sobre PLA_TIPO_PLANILLA por CORR_EMPRESA y CORR_TIPO_PLANILLA.
        public async Task<CResult> DeleteAsync(PLA_TIPO_PLANILLATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            CResult objResultado = new();

            try
            {
                var pWhere = new List<CParameter>
                {
                    new CParameter() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "CORR_TIPO_PLANILLA", Value = Data.CORR_TIPO_PLANILLA, DbType = System.Data.DbType.Int32 },
                };

                objResultado.RowsAffected = (int)await objData.Delete(_TableName, pWhere);
                objResultado.Data = null;
                objResultado.Result = true;
                objResultado.CodeHelper = Data.CORR_TIPO_PLANILLA;
                objResultado.ErrorCode = 0;
                objResultado.ErrorMessage = "";
                objResultado.ErrorSource = "";
            }
            catch (Exception e)
            {
                objResultado.Data = null;
                objResultado.Result = false;
                objResultado.CodeHelper = 0;
                objResultado.ErrorCode = -1;
                objResultado.ErrorMessage = "No se puede eliminar el tipo de planilla porque tiene registros asociados.";
                objResultado.ErrorSource += $"[{e.Source}]";
            }
            finally
            {
                objData.objConnection.Close();
            }

            return objResultado;
        }

        // Qué hace: verifica si otro tipo de la empresa ya usa el mismo nombre.
        // Cómo: consulta V_PLA_TIPO_PLANILLA con SQL directo excluyendo el correlativo indicado.
        public async Task<bool> ExistsNombreAsync(int corrEmpresa, string nombre, int excludeCorr)
        {
            if (corrEmpresa <= 0 || string.IsNullOrWhiteSpace(nombre))
            {
                return false;
            }

            const string sql = @"SELECT TOP 1 1 AS FOUND
                FROM V_PLA_TIPO_PLANILLA
                WHERE CORR_EMPRESA = @CORR_EMPRESA
                AND UPPER(LTRIM(RTRIM(NOMBRE_TIPO_PLANILLA))) = UPPER(LTRIM(RTRIM(@NOMBRE)))
                AND (@EXCLUDE_CORR <= 0 OR CORR_TIPO_PLANILLA <> @EXCLUDE_CORR)";

            try
            {
                var reader = await objData.GetDataReader(System.Data.CommandType.Text, sql, new List<CParameter>
                {
                    new CParameter() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "NOMBRE", Value = nombre.Trim(), DbType = System.Data.DbType.String },
                    new CParameter() { ParameterName = "EXCLUDE_CORR", Value = excludeCorr, DbType = System.Data.DbType.Int32 },
                });

                var exists = reader.Read();
                reader.Close();
                return exists;
            }
            finally
            {
                objData.objConnection.Close();
            }
        }

        // Qué hace: detecta errores de unicidad reportados por SQL Server.
        // Cómo: busca fragmentos conocidos en el mensaje de la excepción.
        private static bool IsDuplicateKeyError(Exception e)
        {
            return e.Message.Contains("duplicate key", StringComparison.OrdinalIgnoreCase) ||
                e.Message.Contains("PRIMARY KEY", StringComparison.OrdinalIgnoreCase) ||
                e.Message.Contains("UNIQUE KEY", StringComparison.OrdinalIgnoreCase);
        }
    }
}
