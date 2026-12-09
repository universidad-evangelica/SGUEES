export interface RankingRevisionFila {
 CORR_PROSPECTO_BECA:number; CLAVE:string; TIPO:'CRITERIO'|'REQUISITO'; CODIGO_CRITERIO:string|null; CORR_BECA_REQUISITO:number|null;
 NOMBRE:string; ESTADO:string; MAXIMO:number; PUNTOS:number|null; CUMPLE:boolean|null; OBSERVACION:string|null; USUARIO:string|null; FECHA:string|null; REVISABLE:boolean;
 FUENTES_JSON?:string|null; CONDICIONES_JSON?:string|null;
 EVIDENCIAS_JSON?:string|null;
 VERSION_CONFIGURACION:string; VERSION_REVISION:string|null; VERSION_SOLICITUD:string; HUELLA_RESPUESTAS:string;
 PUNTAJE_PARCIAL:number|null; PUNTAJE_FINAL:number|null; ESTADO_REQUISITOS:string;
}
export type RankingRevisionCambio=Pick<RankingRevisionFila,'CORR_PROSPECTO_BECA'|'CODIGO_CRITERIO'|'CORR_BECA_REQUISITO'|'CUMPLE'|'PUNTOS'|'OBSERVACION'|'VERSION_CONFIGURACION'|'VERSION_REVISION'|'VERSION_SOLICITUD'|'HUELLA_RESPUESTAS'>;
