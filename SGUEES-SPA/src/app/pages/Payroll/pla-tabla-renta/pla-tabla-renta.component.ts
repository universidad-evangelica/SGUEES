// Vista de mantenimiento maestro-detalle de Tablas de Renta.
import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { take } from 'rxjs/operators';
import { confirm } from 'devextreme/ui/dialog';
import Scrollable from 'devextreme/ui/scroll_view/ui.scrollable';
import { CBaseComponent } from 'src/app/FxAPI/CBaseComponent.component';
import { DataGridMttoComponent } from 'src/app/layouts/data-grid-mtto/data-grid-mtto.component';
import { UpdateType } from 'src/app/shared/models/UpdateType.enum';
import { NotifyType } from 'src/app/shared/models/NotifyType';
import { AppInfoService } from 'src/app/shared/services/app-info.service';
import { environment } from 'src/environments/environment';
import { PlaTablaRenta } from './models/pla-tabla-renta';
import { PlaTablaRentaDeta } from './pla-tabla-renta-deta/models/pla-tabla-renta-deta';
import { PlaTablaRentaDetaService } from './pla-tabla-renta-deta/pla-tabla-renta-deta.service';
import { PlaTablaRentaService } from './pla-tabla-renta.service';

@Component({
	standalone: false,
	selector: 'app-pla-tabla-renta',
	templateUrl: './pla-tabla-renta.component.html',
	styleUrls: ['./pla-tabla-renta.component.scss'],
})
export class PlaTablaRentaComponent extends CBaseComponent implements OnInit, AfterViewInit, OnDestroy {
	@ViewChild(DataGridMttoComponent, { static: false }) dataGrid!: DataGridMttoComponent;
	@ViewChild('gridDetalle', { static: false }) gridDetalle?: any;

	private cleanupDragToScroll?: () => void;

	protected override etiquetaRegistro = 'la tabla de renta';
	protected override requiereEmpresaSesion = true;
	protected override mttoPageSize = 5;
	protected override mttoPageSizes = [5, 10, 25, 50, 100];
	protected override mttoGridKeyExpr = 'CORR_TABLA';
	protected override mttoParchearGridTrasGuardar = true;
	protected override mttoRemoteOperations = false;

	readonly mCLASE_RENTA = [
		{ Key: 'SE', Value: 'Semanal' },
		{ Key: 'QI', Value: 'Quincenal' },
		{ Key: 'MN', Value: 'Mensual' },
		{ Key: 'SM', Value: 'Semestral' },
		{ Key: 'AN', Value: 'Anual' },
		{ Key: 'OP', Value: 'Optativo' },
	];
	mCORR_RUBRO: any[] = [];
	rangos: PlaTablaRentaDeta[] = [];
	readOnly = false;

	private readonly maintenanceSubtitulo = 'Mantenimiento de Tablas de Renta';

	constructor(
		public override appInfoService: AppInfoService,
		public override router: ActivatedRoute,
		private service: PlaTablaRentaService,
		private detaService: PlaTablaRentaDetaService,
		private elRef: ElementRef
	) {
		super(appInfoService, router);
		this.columns = this.service.getColumns();
		this.summary = this.service.getSummary();
	}

	protected override getMttoDataGrid(): DataGridMttoComponent | null {
		return this.dataGrid ?? null;
	}

	get tieneTablaGuardada(): boolean {
		return Number(this.model?.CORR_TABLA ?? 0) > 0;
	}

	displayRubro = (item: any): string => {
		if (!item) {
			return '';
		}
		const nombre = `${item.NOMBRE_RUBRO ?? ''}`.trim();
		const descripcion = `${item.DESCRIPCION_RUBRO ?? ''}`.trim();
		return descripcion && descripcion !== nombre ? `${nombre} - ${descripcion}` : nombre;
	};

	ngOnInit(): void {
		this.subTituloVentana = this.maintenanceSubtitulo;
		this.llenaComboBox();
		this.consultar();
	}

	ngAfterViewInit(): void {
		this.initDragToScroll();
	}

	ngOnDestroy(): void {
		this.cleanupDragToScroll?.();
	}

	// Qué hace: Permite hacer scroll horizontal en la grilla mediante clic y arrastre desde cualquier fila.
	// Cómo lo hace: Mueve el scrollable de DevExtreme para que el contenido y su barra original avancen juntos.
	private initDragToScroll(): void {
		const host = this.elRef.nativeElement as HTMLElement;
		let isDown = false;
		let startX = 0;
		let scrollLeft = 0;
		let hasDragged = false;
		let scrollable: Scrollable | null = null;

		const onMouseDown = (e: MouseEvent) => {
			if (e.button !== 0) return;
			const target = e.target as HTMLElement;

			if (target.closest('.dx-scrollable-scrollbar, .dx-scrollable-scroll, .dx-scrollbar-horizontal, .dx-scrollbar-vertical')) {
				return;
			}

			if (target.closest('button, .dx-button, a, input, select, textarea, .dx-checkbox, .dx-link, [role="button"]')) {
				return;
			}

			const rowsView = target.closest('.dx-datagrid-rowsview') as HTMLElement | null;
			const isTableContent = !!target.closest('.dx-data-row, .dx-datagrid-content');
			if (!rowsView || !isTableContent) return;

			scrollable = Scrollable.getInstance(rowsView) as Scrollable | undefined ?? null;
			if (!scrollable) return;

			isDown = true;
			hasDragged = false;
			startX = e.pageX;
			scrollLeft = scrollable.scrollOffset()?.left ?? 0;
		};

		const onMouseMove = (e: MouseEvent) => {
			if (!isDown || !scrollable) return;
			const walk = e.pageX - startX;
			if (Math.abs(walk) > 4) {
				hasDragged = true;
				scrollable.scrollTo({ left: scrollLeft - walk });
				document.body.style.cursor = 'grabbing';
				document.body.style.userSelect = 'none';
			}
		};

		const onMouseUp = () => {
			if (!isDown) return;
			isDown = false;
			document.body.style.cursor = '';
			document.body.style.removeProperty('user-select');
			if (hasDragged) {
				const suppressClick = (ev: MouseEvent) => {
					ev.stopPropagation();
					ev.preventDefault();
					window.removeEventListener('click', suppressClick, true);
				};
				window.addEventListener('click', suppressClick, true);
			}
		};

		host.addEventListener('mousedown', onMouseDown);
		window.addEventListener('mousemove', onMouseMove);
		window.addEventListener('mouseup', onMouseUp);

		this.cleanupDragToScroll = () => {
			host.removeEventListener('mousedown', onMouseDown);
			window.removeEventListener('mousemove', onMouseMove);
			window.removeEventListener('mouseup', onMouseUp);
		};
	}

	llenaComboBox(): void {
		this.getCORR_RUBRO();
	}

	getCORR_RUBRO(): void {
		this.appInfoService
			.getLookUp('PLA_TABLA_RENTA', 'GEN_RUBRO', 'GetCORR_RUBRO', undefined, environment.UrlGENERALAPI)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.mCORR_RUBRO = response?.Result && Array.isArray(response.Data) ? response.Data : [];
					this.incluirRubroActual();
				},
				error: (error) => this.notifyApiError(error),
			});
	}

	onRubroChanged(value: number | null): void {
		this.model.CORR_RUBRO_RENTA = value != null && Number(value) > 0 ? Number(value) : null;
		const seleccionado = (this.mCORR_RUBRO || []).find(
			(item: any) => Number(item?.CORR_RUBRO) === Number(this.model.CORR_RUBRO_RENTA)
		);
		this.model.NOMBRE_RUBRO = seleccionado?.NOMBRE_RUBRO || '';
	}

	override AsignaStatus(xEstado: UpdateType): void {
		super.AsignaStatus(xEstado);
		if (xEstado === UpdateType.Browse) {
			this.subTituloVentana = this.maintenanceSubtitulo;
			this.readOnly = false;
			this.rangos = [];
		}
	}

	fillParam(xCORR_TABLA?: number): any {
		return { CORR_TABLA: xCORR_TABLA ?? 0 };
	}

	override fillData(xModel?: PlaTablaRenta): PlaTablaRenta {
		if (xModel !== undefined) {
			return {
				CORR_EMPRESA: Number(xModel.CORR_EMPRESA ?? 0),
				CORR_TABLA: Number(xModel.CORR_TABLA ?? 0),
				NOMBRE_TABLA: (xModel.NOMBRE_TABLA ?? '').trim(),
				CLASE_RENTA: xModel.CLASE_RENTA ?? '',
				NOMBRE_CLASE_RENTA: xModel.NOMBRE_CLASE_RENTA ?? '',
				CORR_RUBRO_RENTA:
					xModel.CORR_RUBRO_RENTA != null && Number(xModel.CORR_RUBRO_RENTA) > 0
						? Number(xModel.CORR_RUBRO_RENTA)
						: null,
				NOMBRE_RUBRO: xModel.NOMBRE_RUBRO ?? '',
				USUARIO_CREA: xModel.USUARIO_CREA ?? '',
				FECHA_CREA: xModel.FECHA_CREA ?? new Date(),
				ESTACION_CREA: xModel.ESTACION_CREA ?? '',
				USUARIO_ACTU: xModel.USUARIO_ACTU ?? '',
				FECHA_ACTU: xModel.FECHA_ACTU ?? new Date(),
				ESTACION_ACTU: xModel.ESTACION_ACTU ?? '',
			};
		}

		return {
			CORR_EMPRESA: 1,
			CORR_TABLA: 0,
			NOMBRE_TABLA: '',
			CLASE_RENTA: '',
			NOMBRE_CLASE_RENTA: '',
			CORR_RUBRO_RENTA: null,
			NOMBRE_RUBRO: '',
			USUARIO_CREA: '',
			FECHA_CREA: new Date(),
			ESTACION_CREA: '',
			USUARIO_ACTU: '',
			FECHA_ACTU: new Date(),
			ESTACION_ACTU: '',
		};
	}

	consultar(resetPage = false): void {
		this.consultarMtto({
			load: () => this.service.getAll(this.fillParam()),
			onData: () => {
				this.ordenarModelsPorCorr();
				this.refrescarGridTrasCarga(resetPage);
			},
		});
	}

	private ordenarModelsPorCorr(): void {
		if (!Array.isArray(this.models)) {
			return;
		}
		this.models = [...this.models].sort((a, b) => Number(b.CORR_TABLA) - Number(a.CORR_TABLA));
	}

	protected override aplicarRegistroEnGrid(data: unknown, isAdd: boolean): void {
		if (!this.mttoGridKeyExpr || !data || typeof data !== 'object' || !Array.isArray(this.models)) {
			super.aplicarRegistroEnGrid(data, isAdd);
			return;
		}

		const record = this.fillData(data as PlaTablaRenta);
		const key = this.mttoGridKeyExpr as keyof PlaTablaRenta;
		if (isAdd) {
			this.models = [...this.models, record];
		} else {
			const index = this.models.findIndex((item) => item?.[key] === record[key]);
			if (index >= 0) {
				this.models = this.models.map((item, i) => (i === index ? this.fillData({ ...item, ...record }) : item));
			}
		}
		this.ordenarModelsPorCorr();
		this.refrescarGridTrasCarga(isAdd);
	}

	protected override quitarRegistroDeGrid(keyValue: unknown): void {
		if (!this.mttoGridKeyExpr || !Array.isArray(this.models)) {
			super.quitarRegistroDeGrid(keyValue);
			return;
		}
		const key = this.mttoGridKeyExpr as keyof PlaTablaRenta;
		this.models = this.models.filter((item) => item?.[key] !== keyValue);
		this.refrescarGridTrasCarga(true);
	}

	private refrescarGridTrasCarga(resetPage = false): void {
		setTimeout(() => this.dataGrid?.refreshData(resetPage), 0);
	}

	override rowDblClick(e: any): void {
		const rowData = e?.data ?? e?.row?.data;
		if (rowData) {
			this.model = this.fillData(rowData);
			this.modelUpdate = this.fillData(rowData);
		}
		this.readOnly = true;
		this.incluirRubroActual();
		super.rowDblClick(e);
		this.cargarRangos();
	}

	onEditClick(e: any): void {
		if (!e?.row?.data) {
			return;
		}
		this.model = this.fillData(e.row.data);
		this.readOnly = false;
		this.incluirRubroActual();
		this.editarClick(e);
		this.cargarRangos();
	}

	override nuevo(): void {
		if (!this.asegurarEmpresaSesion()) {
			return;
		}
		this.readOnly = false;
		this.rangos = [];
		super.nuevo();
	}

	guardar(): void {
		if (!this.service.esValido(this.model, this.notifyFx.bind(this))) {
			return;
		}

		this.guardarMtto({
			esValido: () => this.service.esValido(this.model, this.notifyFx.bind(this)),
			insert: () => this.service.insert(this.model),
			update: () => this.service.update(this.model),
			onSuccess: (data, isAdd) => {
				if (!isAdd) {
					return;
				}
				const tabla = this.fillData(data as PlaTablaRenta);
				this.model = tabla;
				this.modelUpdate = this.fillData(tabla);
				this.AsignaStatus(UpdateType.Update);
				this.readOnly = false;
				this.rangos = [];
				this.incluirRubroActual();
			},
		});
	}

	override cancelar(): void {
		super.cancelar((item: any) => item.CORR_TABLA === this.modelUpdate.CORR_TABLA);
	}

	rowRemoving(e: any): void {
		e.cancel = true;
		const corrTabla = Number(e?.data?.CORR_TABLA ?? 0);
		if (corrTabla <= 0) {
			return;
		}

		this.loadingVisible = true;
		this.service
			.delete(this.fillParam(corrTabla))
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.loadingVisible = false;
					if (response?.Result) {
						this.quitarRegistroDeGrid(corrTabla);
						this.notifyFx('Registro eliminado con exito!', NotifyType.Success, { raw: true });
						return;
					}
					this.notificarFalloEliminacionTabla(response);
				},
				error: (error) => {
					this.loadingVisible = false;
					this.notificarFalloEliminacionTabla(error);
				},
			});
	}

	override bloquear(): void {
		this.readOnly = true;
	}

	override habilitar(): void {
		this.readOnly = false;
	}

	override setFocus(): void {
		setTimeout(() => {
			const input = document.querySelector('#nombreTabla .dx-texteditor-input') as HTMLInputElement | null;
			input?.focus();
		});
	}

	agregarRango(): void {
		if (this.readOnly) {
			return;
		}
		// Qué hace: valida que el encabezado exista en BD antes de permitir agregar un rango.
		// Cómo lo hace: verifica que CORR_TABLA sea mayor que cero; si no, muestra alerta y cancela.
		if (!this.model?.CORR_TABLA || this.model.CORR_TABLA <= 0) {
			this.notifyFx('Debe guardar primero el encabezado antes de agregar un rango.', NotifyType.Warning);
			return;
		}
		this.gridDetalle?.instance?.addRow();
	}

	detalleInitNewRow(e: any): void {
		e.data.CORR_RANGO = 0;
		e.data.MONTO_INICIAL = 0;
		e.data.MONTO_FINAL = 0;
		e.data.MONTO_RETENCION = 0;
		e.data.POR_RETENCION = 0;
		e.data.MONTO_EXCEDENTE = 0;
	}

	detalleRowInserted(): void {
		this.cerrarInsercionRango();
	}

	detalleSaved(e: any): void {
		const inserto = (e?.changes ?? []).some((cambio: any) => cambio?.type === 'insert');
		if (inserto) {
			this.cerrarInsercionRango();
		}
	}

	detalleRowInserting(e: any): void {
		if (this.readOnly) {
			e.cancel = true;
			return;
		}
		const fila = { ...e.data, CORR_TABLA: Number(this.model?.CORR_TABLA ?? 0), CORR_RANGO: 0 };
		if (!this.detaService.esValido(fila, this.notifyFx.bind(this))) {
			e.cancel = true;
			return;
		}
		e.cancel = this.ejecutarDetalleConEncabezado(() => this.guardarRangoRemoto({ ...fila, CORR_TABLA: this.model.CORR_TABLA }, true));
	}

	detalleRowUpdating(e: any): void {
		if (this.readOnly) {
			e.cancel = true;
			return;
		}
		const fila = { ...e.oldData, ...e.newData, CORR_TABLA: Number(this.model?.CORR_TABLA ?? 0) };
		if (!this.detaService.esValido(fila, this.notifyFx.bind(this))) {
			e.cancel = true;
			return;
		}
		e.cancel = this.guardarRangoRemoto(fila, false);
	}

	detalleRowRemoving(e: any): void {
		if (this.readOnly || Number(e?.data?.CORR_RANGO) <= 0) {
			e.cancel = true;
			return;
		}

		const corrTabla = Number(this.model.CORR_TABLA);
		const corrRango = Number(e.data.CORR_RANGO);
		e.cancel = confirm('¿Está seguro que desea eliminar este rango de renta?', 'Confirmación').then((aceptar) => {
			if (!aceptar) {
				return true;
			}

			return new Promise<boolean>((resolve) => {
				this.detaService
					.delete(corrTabla, corrRango)
					.pipe(take(1))
					.subscribe({
						next: (response: any) => {
							if (response?.Result) {
								resolve(false);
								return;
							}
							this.notifyApiResponse(response);
							resolve(true);
						},
						error: (error) => {
							this.notifyApiError(error);
							resolve(true);
						},
					});
			});
		});
	}

	private notificarFalloEliminacionTabla(origen: any): void {
		const mensaje = this.textoErrorEliminacion(origen);
		const codigo = Number(origen?.ErrorCode ?? origen?.error?.ErrorCode ?? 0);
		if (this.esRestriccionEliminacionTabla(mensaje) || codigo === 2627) {
			this.notifyFx(
				mensaje || 'No se puede eliminar la tabla de renta porque tiene registros relacionados.',
				NotifyType.Warning,
				{ raw: true }
			);
			return;
		}

		if (origen && typeof origen === 'object' && origen.ErrorMessage !== undefined && origen.status === undefined) {
			this.notifyApiResponse(origen);
			return;
		}

		this.notifyApiError(origen);
	}

	private textoErrorEliminacion(origen: any): string {
		if (typeof origen === 'string') {
			return origen.replace(/^Error:\s*/i, '').trim();
		}

		const candidatos = [
			origen?.ErrorMessage,
			origen?.error?.ErrorMessage,
			typeof origen?.error === 'string' ? origen.error : '',
			origen?.message,
		];
		const texto = candidatos.find((item) => typeof item === 'string' && item.trim());
		return `${texto ?? ''}`.replace(/^Error:\s*/i, '').trim();
	}

	private esRestriccionEliminacionTabla(mensaje: string): boolean {
		const normalizado = mensaje.toLowerCase();
		return (
			normalizado.includes('no se puede eliminar la tabla de renta') ||
			normalizado.includes('rangos de detalle') ||
			normalizado.includes('tiene rangos') ||
			normalizado.includes('tipos de planilla') ||
			normalizado.includes('tipo de planilla') ||
			normalizado.includes('tabla de retención') ||
			normalizado.includes('tabla de retencion')
		);
	}

	private ejecutarDetalleConEncabezado(accion: () => Promise<boolean>): Promise<boolean> {
		return new Promise((resolve) => {
			this.guardarEncabezadoParaDetalle(
				() => {
					accion().then(resolve);
				},
				() => resolve(true)
			);
		});
	}

	private guardarEncabezadoParaDetalle(onSuccess: () => void, onCancel: () => void): void {
		if (this.tieneTablaGuardada) {
			onSuccess();
			return;
		}
		if (!this.service.esValido(this.model, this.notifyFx.bind(this))) {
			onCancel();
			return;
		}
		this.loadingVisible = true;
		this.service
			.insert(this.model)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.loadingVisible = false;
					if (!response?.Result) {
						this.notifyApiResponse(response);
						onCancel();
						return;
					}
					const tabla = this.fillData(response.Data);
					this.model = tabla;
					this.modelUpdate = this.fillData(tabla);
					this.AsignaStatus(UpdateType.Update);
					this.aplicarRegistroEnGrid(tabla, true);
					this.incluirRubroActual();
					onSuccess();
				},
				error: (error) => {
					this.loadingVisible = false;
					this.notifyApiError(error);
					onCancel();
				},
			});
	}

	private guardarRangoRemoto(fila: PlaTablaRentaDeta, esNuevo: boolean): Promise<boolean> {
		return new Promise((resolve) => {
			const request = esNuevo ? this.detaService.insert(fila) : this.detaService.update(fila);
			request.pipe(take(1)).subscribe({
				next: (response: any) => {
					if (!response?.Result) {
						this.notifyApiResponse(response);
						resolve(true);
						return;
					}
					const guardado = this.normalizarRango(response.Data);
					this.notifyFx('Rango guardado correctamente.', NotifyType.Success);
					if (esNuevo) {
						resolve(true);
						this.cerrarInsercionRango(guardado);
						return;
					}
					this.rangos = this.rangos.map((item) => (item.CORR_RANGO === guardado.CORR_RANGO ? guardado : item));
					resolve(false);
				},
				error: (error) => {
					this.notifyApiError(error);
					resolve(true);
				},
			});
		});
	}

	private cerrarInsercionRango(guardado?: PlaTablaRentaDeta): void {
		setTimeout(() => {
			this.gridDetalle?.instance?.cancelEditData();
			if (!guardado) {
				return;
			}
			this.rangos = [...this.rangos, guardado].sort((a, b) => a.CORR_RANGO - b.CORR_RANGO);
			setTimeout(() => this.gridDetalle?.instance?.cancelEditData());
		});
	}

	private cargarRangos(): void {
		const corrTabla = Number(this.model?.CORR_TABLA ?? 0);
		if (corrTabla <= 0) {
			this.rangos = [];
			return;
		}
		this.detaService
			.getAll(corrTabla)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.rangos = response?.Result ? (response.Data ?? []).map((item: any) => this.normalizarRango(item)) : [];
				},
				error: () => {
					this.rangos = [];
				},
			});
	}

	private normalizarRango(row: any): PlaTablaRentaDeta {
		return {
			CORR_EMPRESA: Number(row?.CORR_EMPRESA ?? 0),
			CORR_TABLA: Number(row?.CORR_TABLA ?? 0),
			CORR_RANGO: Number(row?.CORR_RANGO ?? 0),
			MONTO_INICIAL: Number(row?.MONTO_INICIAL ?? 0),
			MONTO_FINAL: Number(row?.MONTO_FINAL ?? 0),
			MONTO_RETENCION: Number(row?.MONTO_RETENCION ?? 0),
			POR_RETENCION: Number(row?.POR_RETENCION ?? 0),
			MONTO_EXCEDENTE: Number(row?.MONTO_EXCEDENTE ?? 0),
		};
	}

	private incluirRubroActual(): void {
		const corr = Number(this.model?.CORR_RUBRO_RENTA);
		if (!corr || corr <= 0) {
			return;
		}
		const lista = Array.isArray(this.mCORR_RUBRO) ? [...this.mCORR_RUBRO] : [];
		if (lista.some((item: any) => Number(item?.CORR_RUBRO) === corr)) {
			return;
		}
		lista.push({
			CORR_RUBRO: corr,
			NOMBRE_RUBRO: this.model?.NOMBRE_RUBRO || '',
			DESCRIPCION_RUBRO: '',
		});
		this.mCORR_RUBRO = lista;
	}
}
