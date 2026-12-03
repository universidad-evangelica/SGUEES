using System.Threading.Tasks;
using eFramework.Core;
using sguees.Models;
namespace sguees.Services
{
    public interface IACA_PLANES_ACADEMICOSService
    {
        Task<CResult> CatalogoCiclos(int empresa);
        Task<CResult> Listado(int empresa);
        Task<CResult> CarrerasEstructura(int empresa);
        Task<CResult> Estructura(int empresa, int plan);
        Task<CResult> GuardarEstructura(int empresa, ACA_PLAN_ESTRUCTURAInput input, string user, string station);
        Task<CResult> GetAllAsync(ACA_PLANES_ACADEMICOSParam data);
        Task<CResult> GetModalidadesAsync(ACA_PLANES_ACADEMICOSParam data);
        Task<CResult> CreateAsync(ACA_PLANES_ACADEMICOSTable data,string user,string station);
        Task<CResult> UpdateAsync(ACA_PLANES_ACADEMICOSTable data,string user,string station);
        Task<CResult> CambiarVigenciaAsync(ACA_PLANES_ACADEMICOSTable data,string user,string station);
    }
}
