// Qué hace: persiste los rangos de PLA_TABLA_RENTA_DETA.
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
    public class PLA_TABLA_RENTA_DETARepository : BaseRepository<PLA_TABLA_RENTA_DETATable>, IPLA_TABLA_RENTA_DETARepository
    {
        private const string _TableName = "PLA_TABLA_RENTA_DETA";
        private const string _ViewName = "V_PLA_TABLA_RENTA_DETA";

        public PLA_TABLA_RENTA_DETARepository(IConfiguration config) :
            base(config.GetConnectionString("defaultConnection"),
                config.GetSection("DbProvider:defaultProvider").Value)
        {
        }

        public Task<CResult> GetAllAsync(List<CParameter> xWhere)
        {
            var empresa = xWhere?.FirstOrDefault(x => x.ParameterName == "CORR_EMPRESA")?.Value;
            var tabla = xWhere?.FirstOrDefault(x => x.ParameterName == "CORR_TABLA")?.Value;
            return GetAllAsync(Convert.ToInt32(empresa ?? 0), Convert.ToInt32(tabla ?? 0));
        }

        // Qué hace: lista los rangos de una tabla.
        // Cómo: lee V_PLA_TABLA_RENTA_DETA por empresa y CORR_TABLA.
        public async Task<CResult> GetAllAsync(int corrEmpresa, int corrTabla)
        {
            CResult objResultado = new();

            if (corrEmpresa <= 0 || corrTabla <= 0)
            {
                objResultado.Data = new List<PLA_TABLA_RENTA_DETAView>();
                objResultado.Result = true;
                objResultado.ErrorCode = 0;
                return objResultado;
            }

            try
            {
                var where = new List<CParameter>
                {
                    new CParameter() { ParameterName = "CORR_EMPRESA", Value = corrEmpresa, DbType = System.Data.DbType.Int32 },
                    new CParameter() { ParameterName = "CORR_TABLA", Value = corrTabla, DbType = System.Data.DbType.Int32 },
                };
                var reader = await objData.GetDataReader(_ViewName, where);
                var rows = new List<PLA_TABLA_RENTA_DETAView>().FromDataReader(reader)
                    .OrderBy(x => x.CORR_RANGO)
                    .ToList();
                reader.Close();

                objResultado.Data = rows;
                objResultado.Result = true;
                objResultado.RowsAffected = rows.Count;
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

        public async Task<CResult> GetAsync(List<CParameter> xWhere)
        {
            CResult objResultado = new();

            try
            {
                var reader = await objData.GetDataReader(_ViewName, xWhere);
                var response = new List<PLA_TABLA_RENTA_DETAView>().FromDataReader(reader).FirstOrDefault();
                reader.Close();
                objResultado.Data = response;
                objResultado.Result = true;
                objResultado.RowsAffected = response == null ? 0 : 1;
                objResultado.ErrorCode = 0;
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

        public async Task<CResult> CreateAsync(PLA_TABLA_RENTA_DETATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            return await SaveAsync(Data, vLOGIN_SISTEMA, vESTACION, UpdateType.Add);
        }

        public async Task<CResult> UpdateAsync(PLA_TABLA_RENTA_DETATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            return await SaveAsync(Data, vLOGIN_SISTEMA, vESTACION, UpdateType.Update);
        }

        public async Task<CResult> DeleteAsync(PLA_TABLA_RENTA_DETATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            CResult objResultado = new();

            try
            {
                var p = BuildMttoParameters(Data, UpdateType.Delete, vLOGIN_SISTEMA, vESTACION);
                await objData.ExecCmd(System.Data.CommandType.StoredProcedure, "PRAL_MTTO_" + _TableName, true, p);
                var sysError = LeerEntero("@SYS_NUMERO_ERROR");
                objResultado.Result = sysError == 0;
                objResultado.RowsAffected = LeerEntero("@SYS_FILAS_AFECTADAS");
                objResultado.CodeHelper = Data.CORR_RANGO;
                objResultado.ErrorCode = sysError == 0 ? 0 : sysError;
                objResultado.ErrorMessage = sysError == 0 ? "" : LeerTexto("@SYS_MENSAJE_ERROR");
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

        private async Task<CResult> SaveAsync(PLA_TABLA_RENTA_DETATable Data, string vLOGIN_SISTEMA, string vESTACION, UpdateType tipo)
        {
            CResult objResultado = new();

            try
            {
                var p = BuildMttoParameters(Data, tipo, vLOGIN_SISTEMA, vESTACION);
                await objData.ExecCmd(System.Data.CommandType.StoredProcedure, "PRAL_MTTO_" + _TableName, true, p);
                var sysError = LeerEntero("@SYS_NUMERO_ERROR");

                if (sysError == 0)
                {
                    Data.CORR_RANGO = LeerEntero("@CORR_RANGO");
                    var xWhere = new List<CParameter>
                    {
                        new CParameter() { ParameterName = "CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
                        new CParameter() { ParameterName = "CORR_TABLA", Value = Data.CORR_TABLA, DbType = System.Data.DbType.Int32 },
                        new CParameter() { ParameterName = "CORR_RANGO", Value = Data.CORR_RANGO, DbType = System.Data.DbType.Int32 },
                    };
                    var reader = await objData.GetDataReader(_ViewName, xWhere);
                    var response = new List<PLA_TABLA_RENTA_DETAView>().FromDataReader(reader).FirstOrDefault();
                    reader.Close();

                    objResultado.Data = response;
                    objResultado.Result = true;
                    objResultado.RowsAffected = 1;
                    objResultado.CodeHelper = Data.CORR_RANGO;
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

        private static List<CParameter> BuildMttoParameters(PLA_TABLA_RENTA_DETATable Data, UpdateType tipo, string login, string estacion)
        {
            return new List<CParameter>
            {
                new CParameter() { ParameterName = "@TIPO_ACTUALIZA", Value = (int)tipo, DbType = System.Data.DbType.Int32 },
                new CParameter() { ParameterName = "@CORR_EMPRESA", Value = Data.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
                new CParameter() { ParameterName = "@CORR_TABLA", Value = Data.CORR_TABLA, DbType = System.Data.DbType.Int32 },
                new CParameter() { ParameterName = "@CORR_RANGO", Value = Data.CORR_RANGO, DbType = System.Data.DbType.Int32, Direction = System.Data.ParameterDirection.InputOutput },
                new CParameter() { ParameterName = "@MONTO_INICIAL", Value = Data.MONTO_INICIAL, DbType = System.Data.DbType.Decimal },
                new CParameter() { ParameterName = "@MONTO_FINAL", Value = Data.MONTO_FINAL, DbType = System.Data.DbType.Decimal },
                new CParameter() { ParameterName = "@MONTO_RETENCION", Value = Data.MONTO_RETENCION, DbType = System.Data.DbType.Decimal },
                new CParameter() { ParameterName = "@POR_RETENCION", Value = Data.POR_RETENCION, DbType = System.Data.DbType.Decimal },
                new CParameter() { ParameterName = "@MONTO_EXCEDENTE", Value = Data.MONTO_EXCEDENTE, DbType = System.Data.DbType.Decimal },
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
