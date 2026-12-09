export interface RankingBanda { minimo:number; maximo:number; incluye_min:number; incluye_max:number; puntos:number; estado:string|null; }
export interface RankingOpcion { id:number; puntos:number; estado:string; pendiente:number; }
export interface RankingCriterio { codigo:string; grupo:string; modo:string; maximo:number; fuentes:string[]; condiciones:{codigo:string;opciones:number[]}[]; bandas:RankingBanda[]; opciones:RankingOpcion[]; escala:number|null; validar_requisito:number|null; }
export interface RankingPerfil { CORR_BECA:number; CORR_FORMULARIO_VERSION:number; VERSION_REGISTRO:string; EDITABLE:boolean; CONFIGURACION:{grupos:{codigo:string;seccion:number;maximo:number}[];criterios:RankingCriterio[]}; }
