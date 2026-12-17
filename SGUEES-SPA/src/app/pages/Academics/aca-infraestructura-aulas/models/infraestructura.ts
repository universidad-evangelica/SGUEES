export type InfraEntidad = 'Categorias' | 'Instalaciones' | 'Niveles' | 'Aulas';
export type InfraDisponibilidad = 'DISPONIBLE' | 'MANTENIMIENTO' | 'FUERA_SERVICIO';
export interface InfraFila {
  CORR_EMPRESA: number; ACTIVO: boolean; VERSION_REGISTRO: string | null; NOMBRE: string;
  CODIGO?: string; CORR_CATEGORIA?: number; REQUIERE_NIVEL?: boolean;
  CORR_FACULTAD?: number | null; NOMBRE_FACULTAD?: string | null;
  CORR_INFRAESTRUCTURA?: number; CORR_SEDE?: number; CORR_NIVEL?: number | null; CORR_AULA?: number;
  NUMERO?: number; CAPACIDAD?: number | null; UBICACION?: string | null; OBSERVACION?: string | null;
  DISPONIBILIDAD?: InfraDisponibilidad; FACULTADES?: number[];
  NOMBRE_SEDE?: string; NOMBRE_CATEGORIA?: string; NOMBRE_INSTALACION?: string; NOMBRE_NIVEL?: string;
  NOMBRES_FACULTADES?: string; CANT_NIVELES?: number; CANT_AULAS?: number;
}
export interface InfraEdicion extends InfraFila {
  CORR_FACULTAD: number | null;
  CODIGO: string; CORR_CATEGORIA: number; REQUIERE_NIVEL: boolean; CORR_INFRAESTRUCTURA: number;
  CORR_SEDE: number; CORR_NIVEL: number | null; CORR_AULA: number; NUMERO: number;
  CANT_NIVELES: number; CAPACIDAD: number | null; UBICACION: string | null; OBSERVACION: string | null;
  DISPONIBILIDAD: InfraDisponibilidad; FACULTADES: number[];
}
export interface InfraSede { CORR_EMPRESA: number; CORR_SEDE: number; NOMBRE_SEDE: string; ACTIVO: boolean; }
export interface InfraFacultad { CORR_EMPRESA: number; CORR_SEDE: number; CORR_FACULTAD: number; NOMBRE_FACULTAD: string; ACTIVO: boolean; }
export interface InfraCatalogos { Categorias: InfraFila[]; Sedes: InfraSede[]; Facultades: InfraFacultad[]; }
export interface InfraColumna { dataField: string; caption: string; width?: number; minWidth?: number; cellTemplate?: string; }
