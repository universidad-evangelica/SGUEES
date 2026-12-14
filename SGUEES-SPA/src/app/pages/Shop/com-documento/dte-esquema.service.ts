import { Injectable } from '@angular/core';
import Ajv, { ErrorObject, ValidateFunction } from 'ajv';
import addFormats from 'ajv-formats';
import esquemaFactura from 'src/assets/dte-esquemas/fe-f-v2.json';
import esquemaCreditoFiscal from 'src/assets/dte-esquemas/fe-ccf-v4.json';

export interface ResultadoEsquemaDte {
	valido: boolean;
	tipoDte: string;
	nombreTipo: string;
	esquema: string;
	mensaje: string;
}

@Injectable({ providedIn: 'root' })
export class DteEsquemaService {
	private readonly validadores: Record<string, ValidateFunction>;

	constructor() {
		const ajv = new Ajv({ allErrors: true, strict: false });
		addFormats(ajv);
		this.validadores = {
			'01': ajv.compile(esquemaFactura),
			'03': ajv.compile(esquemaCreditoFiscal),
		};
	}

	validar(dte: any): ResultadoEsquemaDte {
		const tipoDte = String(dte?.identificacion?.tipoDte ?? '');
		if (tipoDte !== '01' && tipoDte !== '03') {
			return {
				valido: false,
				tipoDte,
				nombreTipo: '',
				esquema: '',
				mensaje: 'El archivo no corresponde a un DTE de consumidor final (01) ni de crédito fiscal (03).',
			};
		}

		const esquema = tipoDte === '01' ? 'fe-f-v2' : 'fe-ccf-v4';
		const nombreTipo = tipoDte === '01'
			? 'Factura electrónica (consumidor final)'
			: 'Comprobante de crédito fiscal';
		const cuerpo = { ...dte };
		delete cuerpo.selloRecibido;
		delete cuerpo.firmaElectronica;
		const validar = this.validadores[tipoDte];
		if (validar(cuerpo)) {
			return { valido: true, tipoDte, nombreTipo, esquema, mensaje: '' };
		}

		return {
			valido: false,
			tipoDte,
			nombreTipo,
			esquema,
			mensaje: `El JSON no cumple el esquema ${esquema} de ${nombreTipo}. ${this.detalle(validar.errors)}`,
		};
	}

	private detalle(errores: ErrorObject[] | null | undefined): string {
		return (errores ?? [])
			.slice(0, 5)
			.map((error) => {
				const ruta = (error.instancePath || '').replace(/\//g, '.').replace(/^\./, '') || 'documento';
				return `${ruta}: ${error.message}`;
			})
			.join(' ');
	}
}
