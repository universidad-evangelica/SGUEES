using System;
using System.Linq;
using System.Threading.Tasks;
using eFramework.Core;
using System.Text.Json;
using SGUEES.Models;
namespace SGUEES.Services {
 public partial class ACA_BEC_TIPOService {
  public Task<CResult> RankingPerfilAsync(int empresa,int beca,int version)=>empresa>0&&beca>0&&version>0?_repo.RankingPerfilAsync(empresa,beca,version):Task.FromResult(ValidationError("Seleccione una versión de su empresa."));
  public async Task<CResult> GuardarRankingPerfilAsync(int empresa,BecaRankingPerfil d,string usuario,string estacion) {
   if(d==null||empresa<=0||d.CORR_BECA<=0||d.CORR_FORMULARIO_VERSION<=0||d.VERSION_REGISTRO?.Length!=8||string.IsNullOrWhiteSpace(usuario)||d.CONFIGURACION==null)
    return ValidationError("Actualice el perfil antes de guardar.");
   var c=d.CONFIGURACION;
   if(c.grupos==null||c.criterios==null||c.grupos.Count==0||c.grupos.Count>30||c.criterios.Count==0||c.criterios.Count>100||c.grupos.Any(g=>g==null||!PuntosValidos(g.maximo))||c.grupos.Sum(g=>g.maximo)!=100)
    return ValidationError("Los máximos de las secciones deben sumar exactamente 100 puntos.");
   foreach(var r in c.criterios) {
    var g=c.grupos.FirstOrDefault(g=>g.codigo==r?.grupo);
    if(r==null||g==null||!PuntosValidos(r.maximo)||r.maximo>g.maximo||r.bandas==null||r.opciones==null||r.fuentes==null||r.condiciones==null||r.bandas.Count>100||r.opciones.Count>100)
     return ValidationError("Revise los máximos y rangos de los criterios.");
    var factor=r.modo=="ANUAL"?(r.escala??1):1;
    if((r.modo=="NUMERO"||r.modo=="PROMEDIO"||r.modo=="ANUAL")&&r.bandas.Count==0)
     return ValidationError("Los criterios numéricos necesitan al menos un rango.");
    if(factor<=0||factor>100)return ValidationError("La escala anual no es válida.");
    foreach(var b in r.bandas)if(b==null||b.minimo<0||b.maximo<b.minimo||(b.minimo==b.maximo&&(b.incluye_min!=1||b.incluye_max!=1))||b.incluye_min<0||b.incluye_min>1||b.incluye_max<0||b.incluye_max>1||!PuntosValidos(b.puntos)||b.puntos*factor>r.maximo||!EstadoValido(b.estado))
     return ValidationError("Hay un rango o puntaje inválido. Los puntos no pueden superar el máximo del criterio.");
    var bandas=r.bandas.OrderBy(b=>b.minimo).ThenBy(b=>b.maximo).ToList();
    for(var i=1;i<bandas.Count;i++)if(bandas[i].minimo<bandas[i-1].maximo||bandas[i].minimo==bandas[i-1].maximo&&bandas[i].incluye_min==1&&bandas[i-1].incluye_max==1)
     return ValidationError("Los rangos de un criterio no pueden superponerse.");
    if(r.opciones.Any(o=>o==null||!PuntosValidos(o.puntos)||o.puntos>r.maximo||!EstadoValido(o.estado)||o.pendiente<0||o.pendiente>1))return ValidationError("Revise los puntos y el tratamiento de las opciones.");
   }
   if(c.criterios.SelectMany(r=>r.opciones).GroupBy(o=>o.id).Any(g=>g.Select(o=>o.puntos).Distinct().Count()>1))
    return ValidationError("Una misma opción debe conservar los mismos puntos en todos los criterios.");
   var actual=await _repo.RankingPerfilAsync(empresa,d.CORR_BECA,d.CORR_FORMULARIO_VERSION);if(!actual.Result)return actual;
   var a=(BecaRankingPerfil)actual.Data;
   if(!a.EDITABLE||!a.VERSION_REGISTRO.SequenceEqual(d.VERSION_REGISTRO))return ValidationError("El perfil cambió o ya no es editable. Actualice antes de guardar.");
   // La pantalla cambia rangos y valoraciones; preserva las fuentes, condiciones y verificaciones del perfil.
   if(Estructura(a.CONFIGURACION)!=Estructura(c))return ValidationError("No se pueden cambiar las preguntas, condiciones ni tipos del perfil con esta operación.");
   return await _repo.GuardarRankingPerfilAsync(empresa,d,usuario,estacion);
  }
  private static bool PuntosValidos(decimal x)=>x>=0&&x<=100&&decimal.Round(x,2)==x;
  private static bool EstadoValido(string x)=>string.IsNullOrEmpty(x)||x=="CALCULADO"||x=="VERIFICAR"||x=="NO_CUMPLE";
  private static string Estructura(BecaRankingConfiguracion c)=>JsonSerializer.Serialize(new{grupos=c.grupos.Select(g=>new{g.codigo,g.seccion}),criterios=c.criterios.Select(r=>new{r.codigo,r.grupo,r.modo,r.fuentes,r.condiciones,r.escala,r.validar_requisito,opciones=r.opciones.Select(o=>o.id)})});
 }
}
