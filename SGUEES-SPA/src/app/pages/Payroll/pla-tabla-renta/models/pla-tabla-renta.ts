// Modelo de la tabla de renta (encabezado).
export interface PlaTablaRenta {
	CORR_EMPRESA: number;
	CORR_TABLA: number;
	NOMBRE_TABLA: string;
	CLASE_RENTA: string;
	NOMBRE_CLASE_RENTA?: string;
	CORR_RUBRO_RENTA: number | null;
	NOMBRE_RUBRO?: string;
	USUARIO_CREA: string;
	FECHA_CREA: Date;
	ESTACION_CREA: string;
	USUARIO_ACTU: string;
	FECHA_ACTU: Date;
	ESTACION_ACTU: string;
}
