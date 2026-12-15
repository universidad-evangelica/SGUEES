using System.Collections.Generic;
using System.Threading.Tasks;
using eFramework.Core;
using eFramework.Data;
using SGUEES.Models;

namespace SGUEES.Repositories
{
    // Qué hace: define el contrato de acceso a datos de PLA_TABLA_RENTA.
    public interface IPLA_TABLA_RENTARepository : IRepository<PLA_TABLA_RENTATable>
    {
        // Qué hace: devuelve el combo de tablas de renta de la empresa.
        Task<CResult> GetLookUpAsync(int corrEmpresa);
    }
}
