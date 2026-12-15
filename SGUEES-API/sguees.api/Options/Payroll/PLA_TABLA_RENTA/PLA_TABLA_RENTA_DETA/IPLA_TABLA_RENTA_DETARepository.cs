using System.Collections.Generic;
using System.Threading.Tasks;
using eFramework.Core;
using eFramework.Data;
using SGUEES.Models;

namespace SGUEES.Repositories
{
    // Qué hace: define el contrato de acceso a datos de los rangos de renta.
    public interface IPLA_TABLA_RENTA_DETARepository : IRepository<PLA_TABLA_RENTA_DETATable>
    {
        Task<CResult> GetAllAsync(int corrEmpresa, int corrTabla);
    }
}
