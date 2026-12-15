using System.Threading.Tasks;
using eFramework.Core;
using SGUEES.Models;

namespace SGUEES.Services
{
    // Qué hace: define el contrato del servicio de mantenimiento de tablas de renta.
    public interface IPLA_TABLA_RENTAService
    {
        Task<CResult> GetAllAsync(PLA_TABLA_RENTAParam xWhere);
        Task<CResult> GetAsync(PLA_TABLA_RENTAParam xWhere);
        Task<CResult> GetLookUpAsync(PLA_TABLA_RENTAParam xWhere);
        Task<CResult> CreateAsync(PLA_TABLA_RENTATable Data, string vLOGIN_SISTEMA, string vESTACION);
        Task<CResult> UpdateAsync(PLA_TABLA_RENTATable Data, string vLOGIN_SISTEMA, string vESTACION);
        Task<CResult> DeleteAsync(PLA_TABLA_RENTATable Data, string vLOGIN_SISTEMA, string vESTACION);
    }
}
