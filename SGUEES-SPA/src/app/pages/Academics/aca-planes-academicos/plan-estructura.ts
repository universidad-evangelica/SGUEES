import type { PlanAcademico } from '../aca-carreras/planes/plan-academico';
export interface CarreraPlan { CORR_CARRERA:number;NOMBRE_CARRERA:string;CORR_FACULTAD:number;NOMBRE_FACULTAD:string;CORR_AREA_ACADEMICA:number;NOMBRE_AREA:string;ACTIVO:boolean; }
export interface NivelPlan { CORR_NIVEL_PLAN:number;NOMBRE_NIVEL:string;ORDEN:number;ACTIVO:boolean;ASIGNATURAS:number; }
export interface MateriaPlan { CORR_MODALIDAD:number|null;NOMBRE_MODALIDAD?:string; CORR_PERIODO_CURSO:number;NOMBRE_CARRERA?:string;DE_ESTA_CARRERA:boolean;DISPONIBLE:boolean;PLAN_ASIGNADO?:string;MODALIDAD_ASIGNADA?:string;ESTADO_DISPONIBILIDAD:string; NOMBRE_PERIODO?:string;NOMBRE_TIPO_PRACTICA?:string; ES_GENERAL:boolean; CORR_ASIGNATURA:number;CODIGO_ASIGNATURA:string;NOMBRE_ASIGNATURA:string;UNIDADES_VALORATIVAS:number;ACTIVO:boolean;ASOCIADA:boolean;CORR_NIVEL_PLAN:number|null;SECUENCIA:number|null; }
export interface CicloPlan { CORR_CICLO_ACADEMICO:number;CORR_SEDE:number;NOMBRE_SEDE:string;ANIO:number;NUMERO_PERIODO:number;ESTADO:string; }
export interface VinculoPlan extends CicloPlan { CORR_NIVEL_PLAN:number;NOMBRE_NIVEL:string;ACTIVO:boolean; }
export interface EstructuraPlan {
 Cabecera:{CORR_PLAN_ACADEMICO:number;CORR_CARRERA:number;CODIGO_PLAN:string;PLAN_VIGENTE:boolean;EN_USO:boolean;VERSION_CURRICULO:string};
 Niveles:NivelPlan[];Asignaturas:MateriaPlan[];CiclosActivos:CicloActivoPlan[];Vinculos:VinculoPlan[];
}
export interface EstructuraInput {
 CORR_PLAN_ACADEMICO:number;VERSION:string;ACCION:'NIVEL'|'MATERIA'|'VINCULO';ACTIVO:boolean;
 CORR_NIVEL_PLAN?:number;NOMBRE_NIVEL?:string;ORDEN?:number;CORR_ASIGNATURA?:number;SECUENCIA?:number;CORR_CICLO_ACADEMICO?:number;CORR_SEDE?:number;
}

export interface PlanListado extends PlanAcademico { NOMBRE_CARRERA:string;CORR_FACULTAD:number;NOMBRE_FACULTAD:string;CORR_AREA_ACADEMICA:number;CANTIDAD_CICLOS_ACTIVOS:number;CANTIDAD_NIVELES:number;CANTIDAD_ASIGNATURAS:number; }

export interface CicloCatalogoPlan { CORR_CICLO_ACADEMICO:number;CORR_AREA_ACADEMICA:number;NOMBRE_AREA:string;ANIO:number;NUMERO_PERIODO:number;ESTADO:string; }
export interface CicloCarreraPlan { CORR_CICLO_ACADEMICO:number;CORR_CARRERA:number; }

export interface CicloActivoPlan { CORR_CICLO_ACADEMICO:number;CORR_AREA_ACADEMICA:number;NOMBRE_AREA:string;ANIO:number;NUMERO_PERIODO:number;ESTADO:string;FECHA_INICIO:string;FECHA_FIN:string;FECHA_INICIO_INSCRIPCION:string;FECHA_FIN_INSCRIPCION:string; }
