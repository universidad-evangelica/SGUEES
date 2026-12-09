using System.Collections.Generic;
using System.Text.Json;
namespace SGUEES.Models {
 public sealed class BecaRankingPerfilFila {
  public int CORR_EMPRESA {get;set;} public int CORR_BECA {get;set;} public int CORR_FORMULARIO_VERSION {get;set;}
  public byte[] VERSION_REGISTRO {get;set;} public string CONFIGURACION {get;set;} public bool EDITABLE {get;set;}
 }
 public sealed class BecaRankingPerfil {
  public int CORR_BECA {get;set;} public int CORR_FORMULARIO_VERSION {get;set;} public byte[] VERSION_REGISTRO {get;set;}
  public bool EDITABLE {get;set;} public BecaRankingConfiguracion CONFIGURACION {get;set;}
 }
 public sealed class BecaRankingConfiguracion {
  public List<BecaRankingGrupo> grupos {get;set;}=new();
  public List<BecaRankingCriterio> criterios {get;set;}=new();
 }
 public sealed class BecaRankingGrupo { public string codigo {get;set;} public decimal maximo {get;set;} public int seccion {get;set;} }
 public sealed class BecaRankingCriterio {
  public string codigo {get;set;} public string grupo {get;set;} public string modo {get;set;} public decimal maximo {get;set;}
  public List<string> fuentes {get;set;}=new(); public List<BecaRankingCondicion> condiciones {get;set;}=new();
  public List<BecaRankingBanda> bandas {get;set;}=new(); public List<BecaRankingOpcion> opciones {get;set;}=new();
  public decimal? escala {get;set;} public int? validar_requisito {get;set;}
 }
 public sealed class BecaRankingCondicion { public string codigo {get;set;} public List<int> opciones {get;set;}=new(); }
 public sealed class BecaRankingBanda { public decimal minimo {get;set;} public decimal maximo {get;set;} public int incluye_min {get;set;} public int incluye_max {get;set;} public decimal puntos {get;set;} public string estado {get;set;} }
 public sealed class BecaRankingOpcion { public int id {get;set;} public decimal puntos {get;set;} public string estado {get;set;} public int pendiente {get;set;} }
 public sealed class BecaRankingOpcionPuntos { public int CORR_OPCION_BECA {get;set;} public decimal PUNTAJE {get;set;} }
}
