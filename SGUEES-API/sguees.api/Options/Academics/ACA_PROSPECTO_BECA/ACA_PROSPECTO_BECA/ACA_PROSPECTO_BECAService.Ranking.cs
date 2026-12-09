using System;
using System.Threading.Tasks;
using eFramework.Core;
using sguees.Models;
namespace sguees.Services {
 public partial class ACA_PROSPECTO_BECAService {
  public Task<CResult> RankingRevisionAsync(int empresa,int solicitud,string usuario)=>empresa>0&&solicitud>0&&!string.IsNullOrWhiteSpace(usuario)?_repo.RankingRevisionAsync(empresa,solicitud,usuario):Task.FromResult(Error("Seleccione una solicitud de su empresa."));
  public Task<CResult> RevisarRankingAsync(int empresa,BecaRankingRevisionCambio d,string usuario,string estacion) {
   if(d==null||empresa<=0||d.CORR_PROSPECTO_BECA<=0||string.IsNullOrWhiteSpace(usuario)||!d.CUMPLE.HasValue||d.VERSION_CONFIGURACION?.Length!=8||d.VERSION_SOLICITUD?.Length!=8||d.HUELLA_RESPUESTAS?.Length!=32||d.VERSION_REVISION!=null&&d.VERSION_REVISION.Length!=8)
    return Task.FromResult(Error("Actualice la evaluación antes de revisar."));
   if((string.IsNullOrWhiteSpace(d.CODIGO_CRITERIO))==(!d.CORR_BECA_REQUISITO.HasValue)||d.CODIGO_CRITERIO?.Length>50||d.CORR_BECA_REQUISITO<=0)
    return Task.FromResult(Error("Seleccione un criterio o requisito válido."));
   d.OBSERVACION=d.OBSERVACION?.Trim();
   if(string.IsNullOrWhiteSpace(d.OBSERVACION)||d.OBSERVACION.Length>1000||d.PUNTOS<0||d.PUNTOS>100||d.PUNTOS.HasValue&&decimal.Round(d.PUNTOS.Value,2)!=d.PUNTOS.Value||d.CUMPLE==false&&d.PUNTOS>0)
    return Task.FromResult(Error("Indique una justificación y puntos válidos. Si no cumple, no puede asignar puntos."));
   return _repo.RevisarRankingAsync(empresa,d,usuario,estacion);
  }
 }
}
