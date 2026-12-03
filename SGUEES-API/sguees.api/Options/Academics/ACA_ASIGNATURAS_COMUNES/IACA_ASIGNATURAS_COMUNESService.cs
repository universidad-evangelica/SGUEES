using eFramework.Core;
using sguees.Models;

namespace sguees.Services
{
    public interface IACA_ASIGNATURAS_COMUNESService
    {
        Task<CResult> GetAllAsync(int empresa);
        Task<CResult> GuardarAsync(ACA_ASIGNATURAS_COMUNESTable data, bool update, int empresa, string user, string station);
        Task<CResult> Materias(int empresa, int asignaturaComun);
        Task<CResult> AsociarMateria(int empresa, ACA_ASIGNATURAS_COMUNESAsignaturaInput data, string user, string station);
    }
}
