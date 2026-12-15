// Qué hace: valida los rangos de la tabla de renta antes de persistirlos.
using System.Threading.Tasks;
using eFramework.Core;
using SGUEES.Models;
using SGUEES.Repositories;

namespace SGUEES.Services
{
    public class PLA_TABLA_RENTA_DETAService : IPLA_TABLA_RENTA_DETAService
    {
        private readonly IPLA_TABLA_RENTA_DETARepository _repo;

        public PLA_TABLA_RENTA_DETAService(IPLA_TABLA_RENTA_DETARepository repo)
        {
            _repo = repo;
        }

        public async Task<CResult> GetAllAsync(PLA_TABLA_RENTA_DETAParam xWhere)
        {
            return await _repo.GetAllAsync(xWhere.CORR_EMPRESA, xWhere.CORR_TABLA);
        }

        public async Task<CResult> CreateAsync(PLA_TABLA_RENTA_DETATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            var error = Validar(Data, false);
            return error ?? await _repo.CreateAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        public async Task<CResult> UpdateAsync(PLA_TABLA_RENTA_DETATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            var error = Validar(Data, true);
            return error ?? await _repo.UpdateAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        public async Task<CResult> DeleteAsync(PLA_TABLA_RENTA_DETATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            if (Data == null || Data.CORR_EMPRESA <= 0 || Data.CORR_TABLA <= 0 || Data.CORR_RANGO <= 0)
            {
                return Error("No se pudo identificar el rango a eliminar.");
            }

            return await _repo.DeleteAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        private static CResult Validar(PLA_TABLA_RENTA_DETATable Data, bool exigeRango)
        {
            if (Data == null)
            {
                return Error("No se recibieron datos del rango.");
            }

            if (Data.CORR_EMPRESA <= 0)
            {
                return Error("No se pudo guardar el rango porque su usuario no tiene una empresa asignada.");
            }

            if (Data.CORR_TABLA <= 0)
            {
                return Error("Guarde la tabla de renta antes de registrar rangos.");
            }

            if (exigeRango && Data.CORR_RANGO <= 0)
            {
                return Error("No se pudo identificar el rango a actualizar.");
            }

            if (Data.MONTO_INICIAL < 0 || Data.MONTO_FINAL < 0 || Data.MONTO_RETENCION < 0 || Data.POR_RETENCION < 0 || Data.MONTO_EXCEDENTE < 0)
            {
                return Error("Los montos del rango no pueden ser negativos.");
            }

            return null;
        }

        private static CResult Error(string message)
        {
            return new CResult
            {
                Result = false,
                ErrorCode = -1,
                ErrorMessage = message,
                ErrorSource = "[PLA_TABLA_RENTA_DETAService]",
            };
        }
    }
}
