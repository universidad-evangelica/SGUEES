export interface OfertaComunInfo { CODIGO_ASIGNATURA_COMUN?: string | null; NOMBRE_PERIODO_COMUN?: string | null; DURACION_MESES_COMUN?: number | null; ACTIVO_ASIGNATURA_COMUN?: boolean | null; }
export interface OfertaFiltro { SEDE: number; ANIO: number; CICLO: number; FACULTAD: number; CARRERA: number; ASIGNATURA: number; }
export type OfertaCatalogoTipo = 'SEDES' | 'ANIOS' | 'PERIODOS' | 'FACULTADES' | 'CARRERAS' | 'ASIGNATURAS' | 'AULAS' | 'COMPARTIDAS' | 'PROFESORES';
export interface OfertaOpcion extends OfertaComunInfo { NOMBRE_ASIGNATURA_COMUN?: string | null; ID: number; NOMBRE: string; FECHA_INICIO?: string; FECHA_FIN?: string; DURACION_MESES?: number; NOMBRE_PERIODO?: string; CORR_MODALIDAD?: number | null; NOMBRE_MODALIDAD?: string | null; CAPACIDAD?: number; }
export interface OfertaHorario { CORR_EMPLEADO?: number | null; NOMBRE_PROFESOR?: string | null; CODIGO_EMPLEADO?: string | null; DIA: number; HORA_INICIO: string; HORA_FIN: string; CORR_AULA: number | null; }
export interface OfertaAcademica extends OfertaComunInfo {
 CORR_EMPRESA?: number; CORR_OFERTA: number; CORR_CICLO_ACADEMICO: number; CORR_SEDE: number; CORR_ASIGNATURA: number;
 CORR_AULA: number; CUPO: number | null; FECHA_INICIO: string; FECHA_FIN: string; ACTIVO: boolean; VERSION_REGISTRO: string | null;
 CORR_CARRERA?: number; CORR_FACULTAD?: number; NOMBRE_CARRERA?: string; NOMBRE_FACULTAD?: string; NOMBRE_ASIGNATURA?: string; CODIGO_ASIGNATURA?: string;
 NOMBRE_ASIGNATURA_COMUN?: string | null; NOMBRE_MODALIDAD?: string | null; NOMBRE_PERIODO?: string; DURACION_MESES?: number; NOMBRE_AULA?: string; CANT_HORARIOS?: number; CANT_COMPARTIDAS?: number;
}
export interface OfertaDetalle { Oferta: OfertaAcademica; Horarios: OfertaHorario[]; Compartidas: { CORR_ASIGNATURA: number }[]; }
export interface OfertaEdicion extends OfertaAcademica { HORARIOS: OfertaHorario[]; COMPARTIDAS: number[]; }
