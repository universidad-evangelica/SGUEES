export interface AsignaturaComun {
  CORR_ASIGNATURA_COMUN: number;
  CORR_EMPRESA: number;
  CODIGO_ASIGNATURA_COMUN: string;
  ALIAS: string | null;
  NOMBRE_ASIGNATURA_COMUN: string;
  FECHA_APERTURA: string | null;
  CORR_PERIODO_CURSO: number | null;
  ACTIVO: boolean;
  NOMBRE_PERIODO?: string;
  FECHA_CREA?: string;
}

export interface AsignaturaComunMateria {
  CORR_ASIGNATURA_COMUN_ASIGNATURA: number | null;
  CORR_ASIGNATURA: number;
  CORR_CARRERA: number;
  CORR_FACULTAD: number;
  NOMBRE_FACULTAD: string;
  NOMBRE_CARRERA: string;
  CODIGO_ASIGNATURA: string;
  NOMBRE_ASIGNATURA: string;
  CORR_PERIODO_CURSO: number;
  NOMBRE_PERIODO: string;
  ACTIVO: boolean;
  ASOCIADO: boolean;
  ASIGNADA_A_OTRA_COMUN: boolean;
  CANTIDAD_PLANES: number;
  PLANES: string | null;
  ETIQUETA?: string;
}

export interface AsociacionAsignaturaComunInput {
  CORR_ASIGNATURA_COMUN: number;
  CORR_ASIGNATURA: number;
  ACTIVO: boolean;
}
