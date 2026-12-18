/** Tipos de la bandeja de actores (jefatura). */
export type ScBandejaActoresTipo = 'REQUISICION' | 'CANDIDATO' | 'MOVIMIENTO';

export type ScBandejaActoresTab = 'REQUISICIONES' | 'CANDIDATOS' | 'MOVIMIENTOS';

export type ScBandejaActoresEstadoCandidato = 'EN_SELECCION' | 'APLICA' | 'NO_APLICA';

export interface ScBandejaActoresHistorialItem {
	FECHA: string;
	USUARIO: string;
	ACCION: string;
	COMENTARIO?: string;
}

export interface ScBandejaActoresItem {
	ID: string;
	TIPO: ScBandejaActoresTipo;
	CODIGO: string;
	DESCRIPCION: string;
	SUBTITULO: string;
	SOLICITANTE: string;
	CARGO_SOLICITANTE?: string;
	FECHA: string;
	ESTADO: string;
	ESTADO_TONE: string;

	CORR_REQUISICION_PERSONAL?: number;
	CORR_MOVIMIENTO_PERSONAL?: number;
	CORR_INSTANCIA?: number;
	CORR_ESTADO_REQUISICION?: number;
	// Qué hace: Nombre descriptivo del estado según la última firma/acción registrada en bitácora (ej. Aprobado JI, Aprobado JU, Aprobado GG).
	// Cómo lo hace: Mapea la columna NOMBRE_ESTADO_FLUJO devuelta por la API para requisiciones.
	NOMBRE_ESTADO_FLUJO?: string;
	CORR_UNIDAD?: number;
	CORR_EXPEDIENTE_CANDIDATO?: number;
	CORR_SOLICITUD_EMPLEO?: number;
	CORR_PERSONA_DATOS?: number | null;
	NOMBRE_UNIDAD?: string;
	NOMBRE_PUESTO?: string;
	NOMBRE_CANDIDATO?: string;
	DUI_CANDIDATO?: string;
	NOMBRE_TIPO_VACANTE?: string;
	NOMBRE_TIPO_MODALIDAD?: string;
	NOMBRE_TIPO_CONTRATACION?: string;
	CANTIDAD_PLAZAS?: number;
	PLAZAS_CUBIERTAS?: number;
	SALARIO?: number;
	HORARIO?: string;
	TIEMPO_CONTRATO?: number;
	JUSTIFICACION?: string;
	ESTADO_CICLO_CANDIDATO?: ScBandejaActoresEstadoCandidato;
	ESTADO_DECISION?: 'PENDIENTE' | 'APLICA' | 'NO_APLICA';
	OBSERVACION_DECISION?: string;
	CANTIDAD_ENTREVISTAS?: number;
	ULTIMA_ENTREVISTA?: string;
	MENSAJE_NOTIFICACION?: string;
	REQUIERE_ATENCION?: boolean;
	ORIGEN_MOVIMIENTO?: string;
	FECHA_EFECTIVA?: string;
	NOMBRE_TIPO_MOVIMIENTO?: string;
	NOMBRE_UNIDAD_ACTUAL?: string;
	NOMBRE_PUESTO_ACTUAL?: string;
	SALARIO_ACTUAL?: number;
	SALARIO_PROPUESTO?: number;
	NOMBRE_MODALIDAD_PROPUESTA?: string;
	HORARIO_PROPUESTO?: string;
	HISTORIAL?: ScBandejaActoresHistorialItem[];
}

export interface ScBandejaActoresKpi {
	KEY: string;
	LABEL: string;
	VALUE: number;
	SUBLABEL: string;
	TONE?: 'default' | 'warning' | 'info' | 'success';
	ICON?: string;
}
