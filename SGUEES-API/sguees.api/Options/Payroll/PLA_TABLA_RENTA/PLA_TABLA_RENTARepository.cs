// Qué hace: persiste y consulta PLA_TABLA_RENTA en SQL Server.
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
    public class PLA_TABLA_RENTARepository : BaseRepository<PLA_TABLA_RENTATable>, IPLA_TABLA_RENTARepository
    {
        private const string _TableName = "PLA_TABLA_RENTA";
        private const string _ViewName = "V_PLA_TABLA_RENTA";

        public PLA_TABLA_RENTARepository(IConfiguration config) :
            base(config.GetConnectionString("defaultConnection"),
                config.GetSection("DbProvider:defaultProvider").Value)
        {
        }

        // Qué hace: lista las tablas de renta de la empresa.
        // Cómo: lee V_PLA_TABLA_RENTA filtrando por CORR_EMPRESA y ordena por CORR_TABLA.
        public async Task<CResult> GetAllAsync(List<CParameter> xWhere)
        {
            CResult objResultado = new();

            try
            {
                var dbWhere = xWhere.Where(x => x.ParameterName == "CORR_EMPRESA").ToList();
                var reader = await objData.GetDataReader(_ViewName, dbWhere);
                var response = new List<PLA_TABLA_RENTAView>().FromDataReader(reader)
                    .OrderBy(x => x.CORR_TABLA)
                    .ToList();
                reader.Close();

                objResultado.Data = response;
                objResultado.Result = true;
                objResultado.RowsAffected = response.Count;
                objResultado.ErrorCode = 0;
                objResultado.ErrorMessage = "";
            }
            catch (Exception e)
            {
                LlenarError(objResultado, e);
            }
            finally
            {
                objData.objConnection.Close();
            }

            return objResultado;
        }

        // Qué hace: obtiene una tabla de renta por empresa y correlativo.
        public async Task<CResult> GetAsync(List<CParameter> xWhere)
        {
            CResult objResultado = new();

            try
            {
                var reader = await objData.GetDataReader(_ViewName, xWhere);
                var response = new List<PLA_TABLA_RENTAView>().FromDataReader(reader).FirstOrDefault();
                reader.Close();

                objResultado.Data = response;
                objResultado.Result = true;
                objResultado.RowsAffected = response == null ? 0 : 1;
                objResultado.CodeHelper = response?.CORR_TABLA ?? 0;
                objResultado.ErrorCode = 0;
                objResultado.ErrorMessage = "";
            }
            catch (Exception e)
            {
                LlenarError(objResultado, e);
            }
            finally
            {
                objData.objConnection.Close();
            }

            return objResultado;
        }

        // Qué hace: devuelve el lookup de tablas de renta que ya tienen rangos.
        // Cómo: ejecuta PRAL_DATA_PLA_TABLA_RENTA con TIPO_CONSULTA de combo (el EXISTS vive solo en esa rama).
        public async Task<CResult> GetLookUpAsync(int corrEmpresa)
        {
            CResult objResultado = new();

            try
            {
                var p = new List<CParameter>
                {
                    new CParameter() { ParameterName = "TIPO_CONSULTA", Value = (int)QueryType.AllRowsComboBox, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "OPCION_CONSULTA", Value = 0, DbType = System.Data.DbType.Int32 },
                };

                var reader = await objData.GetDataReader(System.Data.CommandType.StoredProcedure, "PRAL_DATA_" + _TableName, p);
                var response = new List<PLA_TABLA_RENTAView>().FromDataReader(reader).ToList();
                reader.Close();

                objResultado.Data = response;
                objResultado.Result = true;
                objResultado.RowsAffected = response.Count;
                objResultado.ErrorCode = 0;
                objResultado.ErrorMessage = "";
            }
            catch (Exception e)
            {
                LlenarError(objResultado, e);
            }
            finally
            {
                objData.objConnection.Close();
            }

            return objResultado;
        }

        public async Task<CResult> CreateAsync(PLA_TABLA_RENTATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            return await SaveAsync(Data, vLOGIN_SISTEMA, vESTACION, UpdateType.Add);
        }

        public async Task<CResult> UpdateAsync(PLA_TABLA_RENTATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            return await SaveAsync(Data, vLOGIN_SISTEMA, vESTACION, UpdateType.Update);
        }

        public async Task<CResult> DeleteAsync(PLA_TABLA_RENTATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            CResult objResultado = new();

            try
            {
                var p = BuildMttoParameters(Data, UpdateType.Delete, vLOGIN_SISTEMA, vESTACION);
                await objData.ExecCmd(System.Data.CommandType.StoredProcedure, "PRAL_MTTO_" + _TableName, true, p);
                var sysError = LeerEntero("@SYS_NUMERO_ERROR");
                var sysMensaje = sysError == 0 ? string.Empty : LeerTexto("@SYS_MENSAJE_ERROR");

                objResultado.Data = null;
                objResultado.Result = sysError == 0;
                objResultado.RowsAffected = LeerEntero("@SYS_FILAS_AFECTADAS");
                objResultado.CodeHelper = Data.CORR_TABLA;
                objResultado.ErrorCode = sysError == 0 ? 0 : (MensajeControladoEliminacion(sysMensaje) != null ? 2627 : sysError);
                objResultado.ErrorMessage = sysMensaje;
            }
            catch (Exception e)
            {
                LlenarError(objResultado, e);
                var controlado = MensajeControladoEliminacion(e.Message);
                if (controlado != null)
                {
                    objResultado.ErrorCode = 2627;
                    objResultado.ErrorMessage = controlado;
                }
            }
            finally
            {
                objData.objConnection.Close();
            }

            return objResultado;
        }

        private async Task<CResult> SaveAsync(PLA_TABLA_RENTATable Data, string vLOGIN_SISTEMA, string vESTACION, UpdateType tipo)
        {
            CResult objResultado = new();

            try
            {
                var p = BuildMttoParameters(Data, tipo, vLOGIN_SISTEMA, vESTACION);
                await objData.ExecCmd(System.Data.CommandType.StoredProcedure, "PRAL_MTTO_" + _TableName, true, p);
                var sysError = LeerEntero("@SYS_NUMERO_ERROR");

                if (sysError == 0)
                {
                    Data.CORR_TABLA = LeerEntero("@CORR_TABLA");
                    var xWhere = new List<CParameter>
                    {
                        new CParameter() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
                        new CParameter() { ParameterName = "CORR_TABLA", Value = Data.CORR_TABLA, DbType = System.Data.DbType.Int32 },
                    };
                    var reader = await objData.GetDataReader(_ViewName, xWhere);
                    var response = new List<PLA_TABLA_RENTAView>().FromDataReader(reader).FirstOrDefault();
                    reader.Close();

                    objResultado.Data = response;
                    objResultado.Result = true;
                    objResultado.RowsAffected = 1;
                    objResultado.CodeHelper = Data.CORR_TABLA;
                    objResultado.ErrorCode = 0;
                    objResultado.ErrorMessage = "";
                }
                else
                {
                    objResultado.Result = false;
                    objResultado.ErrorCode = sysError;
                    objResultado.ErrorMessage = LeerTexto("@SYS_MENSAJE_ERROR");
                }
            }
            catch (Exception e)
            {
                LlenarError(objResultado, e);
            }
            finally
            {
                objData.objConnection.Close();
            }

            return objResultado;
        }

        private static List<CParameter> BuildMttoParameters(PLA_TABLA_RENTATable Data, UpdateType tipo, string login, string estacion)
        {
            return new List<CParameter>
            {
                new CParameter() { ParameterName = "@TIPO_ACTUALIZA", Value = (int)tipo, DbType = System.Data.DbType.Int32 },
                new CParameter() { ParameterName = "@CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
                new CParameter() { ParameterName = "@CORR_TABLA", Value = Data.CORR_TABLA, DbType = System.Data.DbType.Int32, Direction = System.Data.ParameterDirection.InputOutput },
                new CParameter() { ParameterName = "@NOMBRE_TABLA", Value = (object)Data.NOMBRE_TABLA ?? DBNull.Value, DbType = System.Data.DbType.String },
                new CParameter() { ParameterName = "@CLASE_RENTA", Value = (object)Data.CLASE_RENTA ?? DBNull.Value, DbType = System.Data.DbType.String },
                new CParameter() { ParameterName = "@CORR_RUBRO_RENTA", Value = Data.CORR_RUBRO_RENTA.HasValue && Data.CORR_RUBRO_RENTA.Value > 0 ? Data.CORR_RUBRO_RENTA.Value : DBNull.Value, DbType = System.Data.DbType.Int32 },
                new CParameter() { ParameterName = "@USUARIO_CREA", Value = (object)Data.USUARIO_CREA ?? DBNull.Value, DbType = System.Data.DbType.String },
                new CParameter() { ParameterName = "@ESTACION_CREA", Value = (object)Data.ESTACION_CREA ?? DBNull.Value, DbType = System.Data.DbType.String },
                new CParameter() { ParameterName = "@FECHA_CREA", Value = Data.FECHA_CREA == default ? DBNull.Value : Data.FECHA_CREA, DbType = System.Data.DbType.DateTime },
                new CParameter() { ParameterName = "@USUARIO_ACTU", Value = (object)Data.USUARIO_ACTU ?? DBNull.Value, DbType = System.Data.DbType.String },
                new CParameter() { ParameterName = "@ESTACION_ACTU", Value = (object)Data.ESTACION_ACTU ?? DBNull.Value, DbType = System.Data.DbType.String },
                new CParameter() { ParameterName = "@FECHA_ACTU", Value = Data.FECHA_ACTU == default ? DBNull.Value : Data.FECHA_ACTU, DbType = System.Data.DbType.DateTime },
                new CParameter() { ParameterName = "@SYS_LOGIN_USUARIO", Value = login ?? string.Empty, DbType = System.Data.DbType.String },
                new CParameter() { ParameterName = "@SYS_ESTACION", Value = estacion ?? string.Empty, DbType = System.Data.DbType.String },
                new CParameter() { ParameterName = "@SYS_FILAS_AFECTADAS", Value = 0, DbType = System.Data.DbType.Int32, Direction = System.Data.ParameterDirection.InputOutput },
                new CParameter() { ParameterName = "@SYS_NUMERO_ERROR", Value = 0, DbType = System.Data.DbType.Int32, Direction = System.Data.ParameterDirection.InputOutput },
                new CParameter() { ParameterName = "@SYS_MENSAJE_ERROR", Value = string.Empty, DbType = System.Data.DbType.String, Direction = System.Data.ParameterDirection.InputOutput, Size = 4000 },
            };
        }

        private int LeerEntero(string nombre)
        {
            var valor = objData.objCommand.Parameters[nombre].Value;
            return valor == null || valor == DBNull.Value ? 0 : Convert.ToInt32(valor);
        }

        private string LeerTexto(string nombre)
        {
            var valor = objData.objCommand.Parameters[nombre].Value;
            return valor == null || valor == DBNull.Value ? string.Empty : Convert.ToString(valor);
        }

        // Qué hace: conserva el texto de negocio del SP cuando SQL lo devuelve como excepción.
        // Cómo: si el mensaje trae la restricción de rangos o de planilla, lo regresa limpio; si no, null.
        private static string MensajeControladoEliminacion(string mensaje)
        {
            var limpio = (mensaje ?? string.Empty).Trim();
            const string prefijo = "Error:";
            if (limpio.StartsWith(prefijo, StringComparison.OrdinalIgnoreCase))
            {
                limpio = limpio.Substring(prefijo.Length).Trim();
            }

            if (limpio.IndexOf("No se puede eliminar la tabla de renta porque tiene rangos de detalle asociados.", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                return "No se puede eliminar la tabla de renta porque tiene rangos de detalle asociados.";
            }

            if (limpio.IndexOf("No se puede eliminar la tabla de renta porque está asociada a uno o más tipos de planilla.", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                return "No se puede eliminar la tabla de renta porque está asociada a uno o más tipos de planilla.";
            }

            return null;
        }

        private static void LlenarError(CResult objResultado, Exception e)
        {
            objResultado.Data = null;
            objResultado.Result = false;
            objResultado.ErrorCode = -1;
            objResultado.ErrorMessage = e.Message;
            objResultado.ErrorSource += $"[{e.Source}]";
        }
    }
}
