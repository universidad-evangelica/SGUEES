using eFramework.Core;
using sguees.Models;

namespace sguees.Repositories
{
    public interface IACA_ASIGNATURAS_COMUNESRepository
    {
        Task<CResult> GetAllAsync(int empresa, int asignaturaComun = 0);
        Task<CResult> GuardarAsync(ACA_ASIGNATURAS_COMUNESTable data, string user, string station);
        Task<CResult> Materias(int empresa, int asignaturaComun);
        Task<CResult> AsociarMateria(int empresa, ACA_ASIGNATURAS_COMUNESAsignaturaInput data, string user, string station);
    }
}
