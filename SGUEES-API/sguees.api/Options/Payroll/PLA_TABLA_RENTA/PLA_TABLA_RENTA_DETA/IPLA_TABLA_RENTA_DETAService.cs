using System.Threading.Tasks;
using eFramework.Core;
using SGUEES.Models;

namespace SGUEES.Services
{
    // Qué hace: define el contrato del servicio de rangos de la tabla de renta.
    public interface IPLA_TABLA_RENTA_DETAService
    {
        Task<CResult> GetAllAsync(PLA_TABLA_RENTA_DETAParam xWhere);
        Task<CResult> CreateAsync(PLA_TABLA_RENTA_DETATable Data, string vLOGIN_SISTEMA, string vESTACION);
        Task<CResult> UpdateAsync(PLA_TABLA_RENTA_DETATable Data, string vLOGIN_SISTEMA, string vESTACION);
        Task<CResult> DeleteAsync(PLA_TABLA_RENTA_DETATable Data, string vLOGIN_SISTEMA, string vESTACION);
    }
}
