// Qué hace: aplica las reglas de la tabla de renta antes de llamar al repositorio.
using System.Collections.Generic;
using System.Threading.Tasks;
using eFramework.Core;
using eFramework.Data;
using SGUEES.Models;
using SGUEES.Repositories;

namespace SGUEES.Services
{
    public class PLA_TABLA_RENTAService : IPLA_TABLA_RENTAService
    {
        private static readonly string[] ClasesValidas = { "SE", "QI", "MN", "SM", "AN", "OP" };
        private readonly IPLA_TABLA_RENTARepository _repo;

        public PLA_TABLA_RENTAService(IPLA_TABLA_RENTARepository repo)
        {
            _repo = repo;
        }

        public async Task<CResult> GetAllAsync(PLA_TABLA_RENTAParam xWhere)
        {
            return await _repo.GetAllAsync(new List<CParameter>
            {
                new CParameter() { ParameterName = "CORR_EMPRESA", Value = xWhere.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
            });
        }

        public async Task<CResult> GetAsync(PLA_TABLA_RENTAParam xWhere)
        {
            return await _repo.GetAsync(new List<CParameter>
            {
                new CParameter() { ParameterName = "CORR_EMPRESA", Value = xWhere.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
                new CParameter() { ParameterName = "CORR_TABLA", Value = xWhere.CORR_TABLA, DbType = System.Data.DbType.Int32 },
            });
        }

        public async Task<CResult> GetLookUpAsync(PLA_TABLA_RENTAParam xWhere)
        {
            return await _repo.GetLookUpAsync(xWhere.CORR_EMPRESA);
        }

        public async Task<CResult> CreateAsync(PLA_TABLA_RENTATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            var error = Validar(Data, false);
            if (error != null)
            {
                return error;
            }

            Normalizar(Data);
            return await _repo.CreateAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        public async Task<CResult> UpdateAsync(PLA_TABLA_RENTATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            var error = Validar(Data, true);
            if (error != null)
            {
                return error;
            }

            Normalizar(Data);
            return await _repo.UpdateAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        public async Task<CResult> DeleteAsync(PLA_TABLA_RENTATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            var empresaError = ValidarEmpresa(Data?.CORR_EMPRESA ?? 0);
            if (empresaError != null)
            {
                return empresaError;
            }

            if (Data.CORR_TABLA <= 0)
            {
                return Error("No se pudo identificar la tabla de renta a eliminar.");
            }

            return await _repo.DeleteAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        private static void Normalizar(PLA_TABLA_RENTATable Data)
        {
            Data.NOMBRE_TABLA = Data.NOMBRE_TABLA?.Trim();
            Data.CLASE_RENTA = Data.CLASE_RENTA?.Trim().ToUpperInvariant();
            if (!Data.CORR_RUBRO_RENTA.HasValue || Data.CORR_RUBRO_RENTA.Value <= 0)
            {
                Data.CORR_RUBRO_RENTA = null;
            }
        }

        private static CResult Validar(PLA_TABLA_RENTATable Data, bool exigeLlave)
        {
            if (Data == null)
            {
                return Error("No se recibieron datos de la tabla de renta.");
            }

            var empresaError = ValidarEmpresa(Data.CORR_EMPRESA);
            if (empresaError != null)
            {
                return empresaError;
            }

            if (exigeLlave && Data.CORR_TABLA <= 0)
            {
                return Error("No se pudo identificar la tabla de renta a actualizar.");
            }

            if (string.IsNullOrWhiteSpace(Data.NOMBRE_TABLA))
            {
                return Error("Debe ingresar el nombre de la tabla.");
            }

            if (Data.NOMBRE_TABLA.Trim().Length > 100)
            {
                return Error("El nombre de la tabla no puede superar 100 caracteres.");
            }

            var clase = Data.CLASE_RENTA?.Trim().ToUpperInvariant();
            if (string.IsNullOrEmpty(clase) || System.Array.IndexOf(ClasesValidas, clase) < 0)
            {
                return Error("Debe seleccionar el tipo de renta.");
            }

            return null;
        }

        private static CResult ValidarEmpresa(int corrEmpresa)
        {
            if (corrEmpresa > 0)
            {
                return null;
            }

            return Error("No se pudo guardar la tabla de renta porque su usuario no tiene una empresa asignada. Solicite que le configuren una empresa por defecto en el sistema.");
        }

        private static CResult Error(string message)
        {
            return new CResult
            {
                Result = false,
                ErrorCode = -1,
                ErrorMessage = message,
                ErrorSource = "[PLA_TABLA_RENTAService]",
            };
        }
    }
}
