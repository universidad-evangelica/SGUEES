// Qué hace: reglas del catálogo de tablas de renta y columnas de la grilla.
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { IResult } from 'src/app/FxAPI/IResult';
import { NotifyType } from 'src/app/shared/models/NotifyType';
import { buildAuditGridColumns } from 'src/app/shared/mtto/mtto-grid.helpers';
import { PlaTablaRenta } from './models/pla-tabla-renta';
import { PlaTablaRentaRepository } from './pla-tabla-renta.repository';

const CLASES = ['SE', 'QI', 'MN', 'SM', 'AN', 'OP'];

@Injectable({
	providedIn: 'root',
})
export class PlaTablaRentaService {
	constructor(private repo: PlaTablaRentaRepository) {}

	esValido(model: PlaTablaRenta, msg: Function): boolean {
		if (!model?.NOMBRE_TABLA || model.NOMBRE_TABLA.trim() === '') {
			msg('Debe ingresar el nombre de la tabla.', NotifyType.Warning);
			return false;
		}

		if (model.NOMBRE_TABLA.trim().length > 100) {
			msg('El nombre de la tabla no puede superar 100 caracteres.', NotifyType.Warning);
			return false;
		}

		if (!model.CLASE_RENTA || CLASES.indexOf(model.CLASE_RENTA) < 0) {
			msg('Debe seleccionar el tipo de renta.', NotifyType.Warning);
			return false;
		}

		return true;
	}

	getAll(param: any): Observable<IResult> {
		return this.repo.getAll([{ Parameter: 'CORR_TABLA', Value: param?.CORR_TABLA ?? 0 }]);
	}

	get(param: any): Observable<IResult> {
		return this.repo.get([{ Parameter: 'CORR_TABLA', Value: param.CORR_TABLA }]);
	}

	insert(model: PlaTablaRenta): Observable<IResult> {
		return this.repo.create(this.body(model));
	}

	update(model: PlaTablaRenta): Observable<IResult> {
		return this.repo.update(this.body(model), [{ Parameter: 'CORR_TABLA', Value: model.CORR_TABLA }]);
	}

	delete(param: any): Observable<IResult> {
		return this.repo.delete([{ Parameter: 'CORR_TABLA', Value: param.CORR_TABLA }]);
	}

	getColumns(): any {
		return [
			{
				dataField: 'CORR_TABLA',
				caption: 'Corr.',
				width: 120,
				minWidth: 120,
				dataType: 'number',
				sortOrder: 'desc',
				sortIndex: 0,
				filterOperations: ['=', '<', '>', '<=', '>='],
			},
			{ dataField: 'NOMBRE_TABLA', caption: 'Nombre de la Tabla', width: 280, minWidth: 280 },
			{ dataField: 'NOMBRE_CLASE_RENTA', caption: 'Tipo', width: 140, minWidth: 140 },
			{ dataField: 'NOMBRE_RUBRO', caption: 'Rubro Renta', width: 180, minWidth: 180 },
			...buildAuditGridColumns({ withDateTimeFilter: true }),
		];
	}

	getSummary(): any {

		return {
			totalItems: [{ column: 'CORR_TABLA', summaryType: 'count', valueFormat: '#,##0', displayFormat: 'Cant: {0}' }],
		};
	}

	private body(model: PlaTablaRenta): any {
		return {
			CORR_TABLA: Number(model?.CORR_TABLA) > 0 ? Number(model.CORR_TABLA) : 0,
			NOMBRE_TABLA: (model?.NOMBRE_TABLA ?? '').trim(),
			CLASE_RENTA: model?.CLASE_RENTA ?? '',
			CORR_RUBRO_RENTA: Number(model?.CORR_RUBRO_RENTA) > 0 ? Number(model.CORR_RUBRO_RENTA) : null,
		};
	}
}
