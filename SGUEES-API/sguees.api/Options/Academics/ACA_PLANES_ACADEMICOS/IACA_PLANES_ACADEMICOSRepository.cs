using System.Threading.Tasks;
using eFramework.Core;
using sguees.Models;
namespace sguees.Repositories
{
    public interface IACA_PLANES_ACADEMICOSRepository
    {
        Task<CResult> CatalogoCiclos(int empresa);
        Task<CResult> Listado(int empresa);
        Task<CResult> CarrerasEstructura(int empresa);
        Task<CResult> Estructura(int empresa, int plan);
        Task<CResult> GuardarEstructura(int empresa, ACA_PLAN_ESTRUCTURAInput input, string user, string station);
        Task<CResult> GetAllAsync(ACA_PLANES_ACADEMICOSParam data);
        Task<CResult> GetModalidadesAsync(ACA_PLANES_ACADEMICOSParam data);
        Task<CResult> WriteAsync(int operation,ACA_PLANES_ACADEMICOSTable data,string user,string station);
    }
}
