// Qué hace: agrupa las reglas de negocio del catálogo Tipo de Planilla.
// Cómo: valida los datos y llama al repositorio para el CRUD; define columnas y campos del formulario.
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { IParam } from 'src/app/FxAPI/IParam';
import { IResult } from 'src/app/FxAPI/IResult';
import { NotifyType } from 'src/app/shared/models/NotifyType';
import { AppInfoService } from 'src/app/shared/services/app-info.service';
import { buildAuditGridColumns } from 'src/app/shared/mtto/mtto-grid.helpers';
import { PlaTipoPlanilla } from './models/pla-tipo-planilla';
import { PlaTipoPlanillaRepository } from './pla-tipo-planilla.repository';

@Injectable({
	providedIn: 'root',
})
// Qué hace: valida los datos de tipo de planilla y coordina el CRUD con el repositorio.
export class PlaTipoPlanillaService {
	constructor(
		private repo: PlaTipoPlanillaRepository,
		private appInfoService: AppInfoService
	) {}

	// Qué hace: consulta las tablas de renta con rangos para el combo Tabla de Retención.
	// Cómo: getLookUp de PLA_TABLA_RENTA (GetCORR_TABLA); el API aplica EXISTS contra PLA_TABLA_RENTA_DETA.
	getTablasRetencion(): Observable<IResult> {
		return this.appInfoService.getLookUp(
			'PLA_TIPO_PLANILLA',
			'PLA_TABLA_RENTA',
			'GetCORR_TABLA',
			undefined,
			environment.UrlTALENTOHUMANONAPI
		);
	}

	// Qué hace: valida los datos del tipo de planilla antes de guardar.
	esValido(model: PlaTipoPlanilla, msg: Function): boolean {
		if (!model.NOMBRE_TIPO_PLANILLA || model.NOMBRE_TIPO_PLANILLA.trim() === '') {
			msg('Debe ingresar el nombre del tipo de planilla.', NotifyType.Warning);
			return false;
		}

		if (model.NOMBRE_TIPO_PLANILLA.trim().length > 100) {
			msg('El nombre del tipo de planilla no puede superar 100 caracteres.', NotifyType.Warning);
			return false;
		}

		if (model.DIAS_PAGO == null || Number(model.DIAS_PAGO) <= 0) {
			msg('Debe ingresar los días de pago.', NotifyType.Warning);
			return false;
		}

		if (model.CORR_TABLA_RETENCION == null || Number(model.CORR_TABLA_RETENCION) <= 0) {
			msg('Debe ingresar la tabla de retención.', NotifyType.Warning);
			return false;
		}

		if (model.DIVISOR_SALARIO_MENSUAL == null || Number(model.DIVISOR_SALARIO_MENSUAL) <= 0) {
			msg('Debe ingresar el divisor de salario mensual.', NotifyType.Warning);
			return false;
		}

		if (model.NOMBRE_CORTO && model.NOMBRE_CORTO.trim().length > 24) {
			msg('El nombre corto no puede superar 24 caracteres.', NotifyType.Warning);
			return false;
		}

		if (model.CLASE_PLANILLA && model.CLASE_PLANILLA.trim().length > 4) {
			msg('La clase de planilla no puede superar 4 caracteres.', NotifyType.Warning);
			return false;
		}

		if (model.NOMBRE_REPORTE_PLANILLA && model.NOMBRE_REPORTE_PLANILLA.trim().length > 50) {
			msg('El reporte de planilla no puede superar 50 caracteres.', NotifyType.Warning);
			return false;
		}

		if (model.NOMBRE_REPORTE_PLANILLA2 && model.NOMBRE_REPORTE_PLANILLA2.trim().length > 50) {
			msg('El reporte de planilla alternativo no puede superar 50 caracteres.', NotifyType.Warning);
			return false;
		}

		if (model.NOMBRE_REPORTE_RECIBO && model.NOMBRE_REPORTE_RECIBO.trim().length > 50) {
			msg('El reporte de recibo no puede superar 50 caracteres.', NotifyType.Warning);
			return false;
		}

		return true;
	}

	// Qué hace: lista los tipos de planilla según los filtros recibidos.
	getAll(param: any): Observable<IResult> {
		return this.repo.getAll(this.buildWhere(param));
	}

	// Qué hace: obtiene un tipo de planilla por su correlativo.
	get(param: any): Observable<IResult> {
		return this.repo.get([{ Parameter: 'CORR_TIPO_PLANILLA', Value: param.CORR_TIPO_PLANILLA }]);
	}

	// Qué hace: crea un tipo de planilla nuevo.
	insert(model: any): Observable<IResult> {
		return this.repo.create(model);
	}

	// Qué hace: actualiza un tipo de planilla existente.
	update(model: any): Observable<IResult> {
		return this.repo.update(model, [{ Parameter: 'CORR_TIPO_PLANILLA', Value: model.CORR_TIPO_PLANILLA }]);
	}

	// Qué hace: elimina un tipo de planilla.
	delete(model: any): Observable<IResult> {
		return this.repo.delete([{ Parameter: 'CORR_TIPO_PLANILLA', Value: model.CORR_TIPO_PLANILLA }]);
	}

	// Qué hace: define las columnas de la grilla de mantenimiento.
	getColumns(): any {
		return [
			{
				dataField: 'CORR_TIPO_PLANILLA',
				caption: 'Código',
				width: 110,
				minWidth: 110,
				dataType: 'number',
				sortOrder: 'desc',
				sortIndex: 0,
				filterOperations: ['=', '<', '>', '<=', '>='],
			},
			{ dataField: 'NOMBRE_TIPO_PLANILLA', caption: 'Planilla', width: 240, minWidth: 240 },
			{ dataField: 'NOMBRE_CORTO', caption: 'Nombre Corto', width: 160, minWidth: 160 },
			{ dataField: 'NOMBRE_CLASE_PLANILLA', caption: 'Clase', width: 150, minWidth: 150 },
			{ dataField: 'DIAS_PAGO', caption: 'Días de Pago', width: 140, minWidth: 140, dataType: 'number', format: '#,##0' },
			{
				dataField: 'DIVISOR_SALARIO_MENSUAL',
				caption: 'Divisor Salario Mensual',
				width: 230,
				minWidth: 230,
				dataType: 'number',
				format: '#,##0.00',
			},
			{ dataField: 'NOMBRE_TABLA', caption: 'Tabla de Retención', width: 260, minWidth: 260 },
			{ dataField: 'NOMBRE_CLASE_PARTIDA', caption: 'Partida de Provisión', width: 220, minWidth: 220 },
			{ dataField: 'USA_TURNOS', caption: 'Usa Turnos', width: 130, minWidth: 130, dataType: 'boolean' },
			{ dataField: 'ES_ADELANTO', caption: 'Es Adelanto', width: 140, minWidth: 140, dataType: 'boolean' },
			{ dataField: 'CALCULO_MENSUAL', caption: 'Cálculo Mensual', width: 170, minWidth: 170, dataType: 'boolean' },
			{ dataField: 'INCLUIR_RESUMEN_PAGO', caption: 'Incluir Resumen', width: 170, minWidth: 170, dataType: 'boolean' },
			{ dataField: 'CALCULO_MENSUAL_RENTA', caption: 'Cálculo Mensual Renta', width: 210, minWidth: 210, dataType: 'boolean' },
			{
				dataField: 'CALCULO_MENSUAL_SEGURO_SOCIAL',
				caption: 'Cálculo Mensual Seguro Social',
				width: 260,
				minWidth: 260,
				dataType: 'boolean',
			},
			{ dataField: 'CALCULO_MENSUAL_AFP', caption: 'Cálculo Mensual AFP', width: 200, minWidth: 200, dataType: 'boolean' },
			{ dataField: 'NOMBRE_REPORTE_PLANILLA', caption: 'Reporte de Planilla', width: 200, minWidth: 200 },
			{ dataField: 'NOMBRE_REPORTE_PLANILLA2', caption: 'Rep. Planilla Alternativo', width: 230, minWidth: 230 },
			{ dataField: 'NOMBRE_REPORTE_RECIBO', caption: 'Reporte de Recibo', width: 190, minWidth: 190 },
			...buildAuditGridColumns({ withDateTimeFilter: true }),
		];
	}

	// Qué hace: define el resumen (contador) de la grilla.
	getSummary(): any {
		return {
			totalItems: [{ column: 'CORR_TIPO_PLANILLA', summaryType: 'count', valueFormat: '#,##0', displayFormat: 'Cant: {0}' }],
		};
	}

	// Qué hace: define los campos y las reglas de validación del formulario.
	getItems(): any {
		return [
			{ dataField: 'CORR_EMPRESA', visible: false },
			{
				dataField: 'CORR_TIPO_PLANILLA',
				label: { text: 'Código' },
				colSpan: 2,
				editorOptions: { readOnly: true },
			},
			{
				dataField: 'NOMBRE_TIPO_PLANILLA',
				label: { text: 'Planilla' },
				colSpan: 4,
				editorOptions: { placeholder: 'Planilla...', showClearButton: true, maxLength: 100 },
				validationRules: [{ type: 'required', message: 'Este campo es obligatorio' }],
			},
			{
				dataField: 'NOMBRE_CORTO',
				label: { text: 'Nombre Corto' },
				colSpan: 2,
				editorOptions: { placeholder: 'Nombre corto...', showClearButton: true, maxLength: 24 },
			},
			{
				dataField: 'CLASE_PLANILLA',
				label: { text: 'Clase' },
				colSpan: 2,
				editorOptions: { placeholder: 'Clase...', showClearButton: true, maxLength: 4 },
			},
			{
				dataField: 'NOMBRE_REPORTE_PLANILLA',
				label: { text: 'Reporte de Planilla' },
				colSpan: 2,
				editorOptions: { placeholder: 'Reporte de planilla...', showClearButton: true, maxLength: 50 },
			},
			{
				dataField: 'NOMBRE_REPORTE_PLANILLA2',
				label: { text: 'Rep. Planilla Alternativo' },
				colSpan: 2,
				editorOptions: { placeholder: 'Reporte alternativo...', showClearButton: true, maxLength: 50 },
			},
			{
				dataField: 'NOMBRE_REPORTE_RECIBO',
				label: { text: 'Reporte de Recibo' },
				colSpan: 2,
				editorOptions: { placeholder: 'Reporte de recibo...', showClearButton: true, maxLength: 50 },
			},
			{
				dataField: 'DIAS_PAGO',
				label: { text: 'Días de Pago' },
				editorType: 'dxNumberBox',
				colSpan: 2,
				editorOptions: { format: '#,##0', min: 0, showSpinButtons: true, showClearButton: true },
				validationRules: [{ type: 'required', message: 'Este campo es obligatorio' }],
			},
			{
				dataField: 'DIVISOR_SALARIO_MENSUAL',
				label: { text: 'Divisor Salario Mensual' },
				editorType: 'dxNumberBox',
				colSpan: 2,
				editorOptions: { format: '#,##0.00', min: 0, showClearButton: true },
				validationRules: [{ type: 'required', message: 'Este campo es obligatorio' }],
			},
			{
				dataField: 'CORR_TABLA_RETENCION',
				label: { text: 'Tabla de Retención' },
				editorType: 'dxSelectBox',
				colSpan: 2,
				editorOptions: {
					dataSource: [],
					valueExpr: 'CORR_TABLA',
					displayExpr: 'NOMBRE_TABLA',
					placeholder: 'Seleccione tabla...',
					searchEnabled: true,
					showClearButton: true,
					dropDownOptions: { width: 'auto', minWidth: 360 },
				},
				validationRules: [{ type: 'required', message: 'Este campo es obligatorio' }],
			},
			{
				dataField: 'CORR_CLASE_PARTIDA_PATRONAL',
				label: { text: 'Partida de Provisión' },
				colSpan: 2,
				editorOptions: { placeholder: 'Seleccione partida...', showClearButton: true },
				template: 'CORR_CLASE_PARTIDA_PATRONALLookup',
			},
			{ dataField: 'ES_ADELANTO', label: { text: 'Es planilla de adelanto' }, editorType: 'dxCheckBox', colSpan: 2 },
			{ dataField: 'USA_TURNOS', label: { text: 'Usa Turnos' }, editorType: 'dxCheckBox', colSpan: 2 },
			{ dataField: 'CALCULO_MENSUAL', label: { text: 'Cálculo Mensual' }, editorType: 'dxCheckBox', colSpan: 2 },
			{ dataField: 'INCLUIR_RESUMEN_PAGO', label: { text: 'Incluir Resumen' }, editorType: 'dxCheckBox', colSpan: 2 },
			{ dataField: 'CALCULO_MENSUAL_RENTA', label: { text: 'Cálculo Mensual Renta' }, editorType: 'dxCheckBox', colSpan: 2 },
			{
				dataField: 'CALCULO_MENSUAL_SEGURO_SOCIAL',
				label: { text: 'Cálculo Mensual Seguro Social' },
				editorType: 'dxCheckBox',
				colSpan: 2,
			},
			{ dataField: 'CALCULO_MENSUAL_AFP', label: { text: 'Cálculo Mensual AFP' }, editorType: 'dxCheckBox', colSpan: 2 },
		];
	}

	// Qué hace: arma los filtros de consulta a partir de los parámetros recibidos.
	private buildWhere(param: any): IParam[] {
		const xWhere: IParam[] = [];

		if (param.CORR_TIPO_PLANILLA) {
			xWhere.push({ Parameter: 'CORR_TIPO_PLANILLA', Value: param.CORR_TIPO_PLANILLA });
		}

		return xWhere;
	}
}
