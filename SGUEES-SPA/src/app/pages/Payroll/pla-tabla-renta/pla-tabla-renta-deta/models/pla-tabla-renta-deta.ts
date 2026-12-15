// Modelo de un rango de la tabla de renta.
export interface PlaTablaRentaDeta {
	CORR_EMPRESA: number;
	CORR_TABLA: number;
	CORR_RANGO: number;
	MONTO_INICIAL: number | null;
	MONTO_FINAL: number | null;
	MONTO_RETENCION: number | null;
	POR_RETENCION: number | null;
	MONTO_EXCEDENTE: number | null;
}
