using System.Collections.Generic;
using System.Threading.Tasks;
using eFramework.Core;
using eFramework.Data;
using sguees.Models;

namespace sguees.Repositories
{
    public interface IACA_PROSPECTO_BECARepository : IRepository<ACA_PROSPECTO_BECATable>
    {
        Task<CResult> RankingRevisionAsync(int empresa,int solicitud,string usuario);
        Task<CResult> RevisarRankingAsync(int empresa,BecaRankingRevisionCambio data,string usuario,string estacion);
        Task<CResult> GetFlujoAsync(List<CParameter> parametros);
        Task<CResult> GetBitacoraFlujoAsync(List<CParameter> parametros);
        Task<CResult> GetBitacoraEdicionAsync(List<CParameter> parametros);
        Task<CResult> AccionFlujoAsync(int empresa, BecaSolicitudResolucion data, string operacion, string usuario, string estacion);
    }
}
