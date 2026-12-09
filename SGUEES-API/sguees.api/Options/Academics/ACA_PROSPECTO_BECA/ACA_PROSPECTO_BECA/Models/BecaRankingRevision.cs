using System;
namespace sguees.Models {
 public sealed class BecaRankingRevisionFila {
  public int CORR_EMPRESA {get;set;} public int CORR_PROSPECTO_BECA {get;set;} public string CLAVE {get;set;} public string TIPO {get;set;}
  public string CODIGO_CRITERIO {get;set;} public int? CORR_BECA_REQUISITO {get;set;} public string NOMBRE {get;set;} public string ESTADO {get;set;}
  public string FUENTES_JSON {get;set;} public string CONDICIONES_JSON {get;set;}
  public string EVIDENCIAS_JSON {get;set;}
  public decimal MAXIMO {get;set;} public decimal? PUNTOS {get;set;} public bool? CUMPLE {get;set;} public string OBSERVACION {get;set;}
  public string USUARIO {get;set;} public DateTime? FECHA {get;set;} public bool REVISABLE {get;set;}
  public byte[] VERSION_CONFIGURACION {get;set;} public byte[] VERSION_REVISION {get;set;} public byte[] VERSION_SOLICITUD {get;set;} public byte[] HUELLA_RESPUESTAS {get;set;}
  public decimal? PUNTAJE_PARCIAL {get;set;} public decimal? PUNTAJE_FINAL {get;set;} public string ESTADO_REQUISITOS {get;set;}
 }
 public sealed class BecaRankingRevisionCambio {
  public int CORR_PROSPECTO_BECA {get;set;} public string CODIGO_CRITERIO {get;set;} public int? CORR_BECA_REQUISITO {get;set;}
  public bool? CUMPLE {get;set;} public decimal? PUNTOS {get;set;} public string OBSERVACION {get;set;}
  public byte[] VERSION_CONFIGURACION {get;set;} public byte[] VERSION_REVISION {get;set;} public byte[] VERSION_SOLICITUD {get;set;} public byte[] HUELLA_RESPUESTAS {get;set;}
 }
}
