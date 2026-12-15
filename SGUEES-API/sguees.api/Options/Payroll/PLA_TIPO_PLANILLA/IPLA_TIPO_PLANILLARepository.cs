using System.Collections.Generic;
using System.Threading.Tasks;
using eFramework.Core;
using eFramework.Data;
using SGUEES.Models;

namespace SGUEES.Repositories
{
    // Qué hace: define el contrato de acceso a datos de PLA_TIPO_PLANILLA.
    public interface IPLA_TIPO_PLANILLARepository : IRepository<PLA_TIPO_PLANILLATable>
    {
        // Qué hace: indica si el nombre ya existe en la empresa.
        Task<bool> ExistsNombreAsync(int corrEmpresa, string nombre, int excludeCorr);
    }
}
