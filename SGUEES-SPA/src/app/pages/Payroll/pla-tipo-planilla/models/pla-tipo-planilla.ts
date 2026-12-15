// Modelo TypeScript de tipo de planilla (campos del formulario y grilla).
export interface PlaTipoPlanilla {
	CORR_EMPRESA: number;
	CORR_TIPO_PLANILLA: number;
	NOMBRE_TIPO_PLANILLA: string;
	DIAS_PAGO: number | null;
	USA_TURNOS: boolean;
	CORR_TABLA_RETENCION: number | null;
	NOMBRE_TABLA?: string;
	CALCULO_MENSUAL: boolean | null;
	DIVISOR_SALARIO_MENSUAL: number | null;
	CORR_CLASE_PARTIDA_PATRONAL: number | null;
	NOMBRE_CLASE_PARTIDA?: string;
	ES_ADELANTO: boolean | null;
	NOMBRE_REPORTE_PLANILLA: string;
	NOMBRE_REPORTE_RECIBO: string;
	CLASE_PLANILLA: string;
	NOMBRE_CLASE_PLANILLA?: string;
	INCLUIR_RESUMEN_PAGO: boolean | null;
	NOMBRE_REPORTE_PLANILLA2: string;
	CALCULO_MENSUAL_AFP: boolean | null;
	CALCULO_MENSUAL_RENTA: boolean | null;
	CALCULO_MENSUAL_SEGURO_SOCIAL: boolean | null;
	NOMBRE_CORTO: string;
	USUARIO_CREA: string;
	FECHA_CREA: Date;
	ESTACION_CREA: string;
	USUARIO_ACTU: string;
	FECHA_ACTU: Date;
	ESTACION_ACTU: string;
}
