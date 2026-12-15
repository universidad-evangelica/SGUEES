// Qué hace: reglas de los rangos de la tabla de renta.
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { IResult } from 'src/app/FxAPI/IResult';
import { NotifyType } from 'src/app/shared/models/NotifyType';
import { PlaTablaRentaDeta } from './models/pla-tabla-renta-deta';
import { PlaTablaRentaDetaRepository } from './pla-tabla-renta-deta.repository';

@Injectable({ providedIn: 'root' })
export class PlaTablaRentaDetaService {
	constructor(private repo: PlaTablaRentaDetaRepository) {}

	esValido(row: PlaTablaRentaDeta, msg: Function): boolean {
		const campos = [
			row?.MONTO_INICIAL,
			row?.MONTO_FINAL,
			row?.MONTO_RETENCION,
			row?.POR_RETENCION,
			row?.MONTO_EXCEDENTE,
		];
		if (campos.some((valor) => valor == null || valor === ('' as any) || Number.isNaN(Number(valor)))) {
			msg('Debe completar todos los montos del rango.', NotifyType.Warning);
			return false;
		}

		const numeros = campos.map((valor) => Number(valor));
		if (numeros.some((valor) => valor < 0)) {
			msg('Los montos del rango no pueden ser negativos.', NotifyType.Warning);
			return false;
		}

		return true;
	}

	getAll(corrTabla: number): Observable<IResult> {
		return this.repo.getAll(corrTabla);
	}

	insert(row: PlaTablaRentaDeta): Observable<IResult> {
		return this.repo.create(row);
	}

	update(row: PlaTablaRentaDeta): Observable<IResult> {
		return this.repo.update(row);
	}

	delete(corrTabla: number, corrRango: number): Observable<IResult> {
		return this.repo.delete(corrTabla, corrRango);
	}
}
