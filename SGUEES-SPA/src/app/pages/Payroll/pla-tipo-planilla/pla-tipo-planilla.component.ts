// Vista de mantenimiento de Tipo de Planilla (CRUD del catálogo Payroll).
import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { catchError, take } from 'rxjs/operators';
import Scrollable from 'devextreme/ui/scroll_view/ui.scrollable';
import { environment } from 'src/environments/environment';
import { CBaseComponent } from 'src/app/FxAPI/CBaseComponent.component';
import { DataGridMttoComponent } from 'src/app/layouts/data-grid-mtto/data-grid-mtto.component';
import { UpdateType } from 'src/app/shared/models/UpdateType.enum';
import { AppInfoService } from 'src/app/shared/services/app-info.service';
import { PlaTipoPlanilla } from './models/pla-tipo-planilla';
import { PlaTipoPlanillaService } from './pla-tipo-planilla.service';

@Component({
	standalone: false,
	selector: 'app-pla-tipo-planilla',
	templateUrl: './pla-tipo-planilla.component.html',
	styleUrls: ['./pla-tipo-planilla.component.scss'],
})
// Qué hace: coordina la grilla, el formulario y las llamadas al servicio de tipo de planilla.
export class PlaTipoPlanillaComponent extends CBaseComponent implements OnInit, AfterViewInit, OnDestroy {
	@ViewChild(DataGridMttoComponent, { static: false }) dataGrid!: DataGridMttoComponent;

	private cleanupDragToScroll?: () => void;

	protected override etiquetaRegistro = 'el tipo de planilla';
	protected override requiereEmpresaSesion = true;
	protected override mttoPageSize = 5;
	protected override mttoPageSizes = [5, 10, 25, 50, 100];
	protected override mttoGridKeyExpr = 'CORR_TIPO_PLANILLA';
	protected override mttoParchearGridTrasGuardar = true;
	protected override mttoRemoteOperations = false;

	mCORR_CLASE_PARTIDA: any;
	mCORR_TABLA: any[] = [];
	// Qué hace: opciones fijas del combo Clase de Planilla sincronizadas con V_PLA_TIPO_PLANILLA.
	readonly mCLASE_PLANILLA = [
		{ Key: 'SUEL', Value: 'Sueldos' },
		{ Key: 'COMI', Value: 'Comisiones' },
		{ Key: 'VACA', Value: 'Vacaciones' },
		{ Key: 'INDE', Value: 'Indemnizaciones' },
		{ Key: 'AGUI', Value: 'Aguinaldos' },
		{ Key: 'ADEL', Value: 'Adelantos' },
		{ Key: 'OTRO', Value: 'Otros' },
	];
	readOnly = false;
	clasePartidaLookupColumns = [
		{ dataField: 'CORR_CLASE_PARTIDA', caption: 'Código', width: 90 },
		{ dataField: 'NOMBRE_CLASE_PARTIDA', caption: 'Clase de partida', width: 280 },
	];

	private readonly maintenanceSubtitulo = 'Mantenimiento de Tipo de Planilla';
	private readonly camposEditables = [
		'NOMBRE_TIPO_PLANILLA',
		'NOMBRE_CORTO',
		'CLASE_PLANILLA',
		'NOMBRE_REPORTE_PLANILLA',
		'NOMBRE_REPORTE_PLANILLA2',
		'NOMBRE_REPORTE_RECIBO',
		'DIAS_PAGO',
		'DIVISOR_SALARIO_MENSUAL',
		'CORR_TABLA_RETENCION',
		'ES_ADELANTO',
		'USA_TURNOS',
		'CALCULO_MENSUAL',
		'INCLUIR_RESUMEN_PAGO',
		'CALCULO_MENSUAL_RENTA',
		'CALCULO_MENSUAL_SEGURO_SOCIAL',
		'CALCULO_MENSUAL_AFP',
	];

	constructor(
		public override appInfoService: AppInfoService,
		public override router: ActivatedRoute,
		private service: PlaTipoPlanillaService,
		private elRef: ElementRef
	) {
		super(appInfoService, router);
		this.selectedLookUpCORR_CLASE_PARTIDA = this.selectedLookUpCORR_CLASE_PARTIDA.bind(this);
		this.columns = this.service.getColumns();
		this.summary = this.service.getSummary();
		this.items = this.service.getItems();
	}

	// Qué hace: entrega la referencia del grid de mantenimiento al framework base.
	protected override getMttoDataGrid(): DataGridMttoComponent | null {
		return this.dataGrid ?? null;
	}

	// Qué hace: alterna simultáneamente los cuatro switches de cálculo mensual.
	toggleCalculosMensuales(): void {
		const todosActivos =
			Boolean(this.model.CALCULO_MENSUAL) &&
			Boolean(this.model.CALCULO_MENSUAL_RENTA) &&
			Boolean(this.model.CALCULO_MENSUAL_SEGURO_SOCIAL) &&
			Boolean(this.model.CALCULO_MENSUAL_AFP);
		const nuevoValor = !todosActivos;
		this.model.CALCULO_MENSUAL = nuevoValor;
		this.model.CALCULO_MENSUAL_RENTA = nuevoValor;
		this.model.CALCULO_MENSUAL_SEGURO_SOCIAL = nuevoValor;
		this.model.CALCULO_MENSUAL_AFP = nuevoValor;
	}

	// Qué hace: prepara la pantalla al abrirla.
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

	// Qué hace: carga los lookups necesarios para el formulario.
	llenaComboBox(): void {
		this.getCORR_CLASE_PARTIDA();
		this.getCORR_TABLA();
	}

	// Qué hace: obtiene las tablas de renta con rangos para el combo de retención.
	getCORR_TABLA(): void {
		this.service
			.getTablasRetencion()
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.mCORR_TABLA = response?.Result && Array.isArray(response.Data) ? response.Data : [];
					this.incluirTablaActual();
				},
				error: (error: any) => {
					this.notifyApiError(error);
				},
			});
	}

	// Qué hace: actualiza la tabla de retención seleccionada.
	onTablaRetencionChanged(value: number | null): void {
		this.model.CORR_TABLA_RETENCION = value && Number(value) > 0 ? Number(value) : null;
		const seleccionado = (this.mCORR_TABLA || []).find(
			(item: any) => Number(item?.CORR_TABLA) === Number(this.model.CORR_TABLA_RETENCION)
		);
		this.model.NOMBRE_TABLA = seleccionado?.NOMBRE_TABLA || '';
	}

	// Qué hace: conserva en el combo la tabla ya guardada cuando no viene en el catálogo.
	private incluirTablaActual(): void {
		const corr = Number(this.model?.CORR_TABLA_RETENCION);
		if (!corr || corr <= 0) {
			return;
		}
		const lista = Array.isArray(this.mCORR_TABLA) ? [...this.mCORR_TABLA] : [];
		if (lista.some((item: any) => Number(item?.CORR_TABLA) === corr)) {
			return;
		}
		lista.push({
			CORR_TABLA: corr,
			NOMBRE_TABLA: this.model?.NOMBRE_TABLA || '',
		});
		this.mCORR_TABLA = lista;
	}

	// Qué hace: obtiene el catálogo de clases de partida para la partida de provisión.
	getCORR_CLASE_PARTIDA(): void {
		this.appInfoService
			.getLookUp(
				'PLA_TIPO_PLANILLA',
				'CON_CLASE_PARTIDA',
				'GetCORR_CLASE_PARTIDA',
				undefined,
				environment.UrlCONTAAPI
			)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.mCORR_CLASE_PARTIDA = response.Data;
						this.incluirClasePartidaActual();
					}
				},
				error: (error: any) => {
					this.notifyApiError(error);
				},
			});
	}

	// Qué hace: devuelve la clave de la clase de partida seleccionada en el lookup.
	selectedLookUpCORR_CLASE_PARTIDA(vRow: any): any {
		return vRow[0].CORR_CLASE_PARTIDA;
	}

	// Qué hace: actualiza la partida de provisión seleccionada en el modelo.
	onClasePartidaChanged(value: number | null): void {
		this.model.CORR_CLASE_PARTIDA_PATRONAL = value && value > 0 ? value : null;
		const seleccionado = (this.mCORR_CLASE_PARTIDA || []).find(
			(item: any) => Number(item?.CORR_CLASE_PARTIDA) === Number(this.model.CORR_CLASE_PARTIDA_PATRONAL)
		);
		this.model.NOMBRE_CLASE_PARTIDA = seleccionado?.NOMBRE_CLASE_PARTIDA || '';
	}

	// Qué hace: conserva en el combo la clase de partida ya guardada cuando no viene en el catálogo.
	private incluirClasePartidaActual(): void {
		const corr = Number(this.model?.CORR_CLASE_PARTIDA_PATRONAL);
		if (!corr || corr <= 0) {
			return;
		}

		const lista = Array.isArray(this.mCORR_CLASE_PARTIDA) ? [...this.mCORR_CLASE_PARTIDA] : [];
		if (lista.some((item: any) => Number(item?.CORR_CLASE_PARTIDA) === corr)) {
			return;
		}

		lista.push({
			CORR_CLASE_PARTIDA: corr,
			NOMBRE_CLASE_PARTIDA: this.model?.NOMBRE_CLASE_PARTIDA || '',
		});
		this.mCORR_CLASE_PARTIDA = lista;
	}

	// Qué hace: reacciona a los cambios de estado del formulario.
	override AsignaStatus(xEstado: UpdateType): void {
		super.AsignaStatus(xEstado);
		if (xEstado === UpdateType.Browse) {
			this.subTituloVentana = this.maintenanceSubtitulo;
		}
	}

	// Qué hace: construye el filtro por correlativo de tipo de planilla.
	fillParam(xCORR_TIPO_PLANILLA?: number): any {
		return { CORR_TIPO_PLANILLA: xCORR_TIPO_PLANILLA ?? 0 };
	}

	// Qué hace: construye el modelo de tipo de planilla para el formulario.
	override fillData(xModel?: PlaTipoPlanilla): PlaTipoPlanilla {
		if (xModel !== undefined) {
			return {
				CORR_EMPRESA: xModel.CORR_EMPRESA,
				CORR_TIPO_PLANILLA: xModel.CORR_TIPO_PLANILLA,
				NOMBRE_TIPO_PLANILLA: xModel.NOMBRE_TIPO_PLANILLA,
				DIAS_PAGO: xModel.DIAS_PAGO,
				USA_TURNOS: !!xModel.USA_TURNOS,
				CORR_TABLA_RETENCION: xModel.CORR_TABLA_RETENCION,
				NOMBRE_TABLA: xModel.NOMBRE_TABLA,
				CALCULO_MENSUAL: !!xModel.CALCULO_MENSUAL,
				DIVISOR_SALARIO_MENSUAL: xModel.DIVISOR_SALARIO_MENSUAL,
				CORR_CLASE_PARTIDA_PATRONAL: xModel.CORR_CLASE_PARTIDA_PATRONAL,
				NOMBRE_CLASE_PARTIDA: xModel.NOMBRE_CLASE_PARTIDA,
				ES_ADELANTO: !!xModel.ES_ADELANTO,
				NOMBRE_REPORTE_PLANILLA: xModel.NOMBRE_REPORTE_PLANILLA,
				NOMBRE_REPORTE_RECIBO: xModel.NOMBRE_REPORTE_RECIBO,
				CLASE_PLANILLA: xModel.CLASE_PLANILLA,
				INCLUIR_RESUMEN_PAGO: !!xModel.INCLUIR_RESUMEN_PAGO,
				NOMBRE_REPORTE_PLANILLA2: xModel.NOMBRE_REPORTE_PLANILLA2,
				CALCULO_MENSUAL_AFP: !!xModel.CALCULO_MENSUAL_AFP,
				CALCULO_MENSUAL_RENTA: !!xModel.CALCULO_MENSUAL_RENTA,
				CALCULO_MENSUAL_SEGURO_SOCIAL: !!xModel.CALCULO_MENSUAL_SEGURO_SOCIAL,
				NOMBRE_CORTO: xModel.NOMBRE_CORTO,
				USUARIO_CREA: xModel.USUARIO_CREA,
				FECHA_CREA: xModel.FECHA_CREA,
				ESTACION_CREA: xModel.ESTACION_CREA,
				USUARIO_ACTU: xModel.USUARIO_ACTU,
				FECHA_ACTU: xModel.FECHA_ACTU,
				ESTACION_ACTU: xModel.ESTACION_ACTU,
			};
		}

		return {
			CORR_EMPRESA: 1,
			CORR_TIPO_PLANILLA: 0,
			NOMBRE_TIPO_PLANILLA: '',
			DIAS_PAGO: null,
			USA_TURNOS: false,
			CORR_TABLA_RETENCION: null,
			NOMBRE_TABLA: '',
			CALCULO_MENSUAL: false,
			DIVISOR_SALARIO_MENSUAL: null,
			CORR_CLASE_PARTIDA_PATRONAL: null,
			NOMBRE_CLASE_PARTIDA: '',
			ES_ADELANTO: false,
			NOMBRE_REPORTE_PLANILLA: '',
			NOMBRE_REPORTE_RECIBO: '',
			CLASE_PLANILLA: '',
			INCLUIR_RESUMEN_PAGO: false,
			NOMBRE_REPORTE_PLANILLA2: '',
			CALCULO_MENSUAL_AFP: false,
			CALCULO_MENSUAL_RENTA: false,
			CALCULO_MENSUAL_SEGURO_SOCIAL: false,
			NOMBRE_CORTO: '',
			USUARIO_CREA: '',
			FECHA_CREA: new Date(),
			ESTACION_CREA: '',
			USUARIO_ACTU: '',
			FECHA_ACTU: new Date(),
			ESTACION_ACTU: '',
		};
	}

	// Qué hace: carga el listado de tipos de planilla y refresca la grilla.
	consultar(resetPage = false): void {
		this.consultarMtto({
			load: () => this.service.getAll(this.fillParam()),
			onData: () => {
				this.ordenarModelsPorCorr();
				this.refrescarGridTrasCarga(resetPage);
			},
		});
	}

	// Qué hace: deja primero el tipo de planilla creado más recientemente.
	private ordenarModelsPorCorr(): void {
		if (!Array.isArray(this.models)) {
			return;
		}

		this.models = [...this.models].sort((a, b) => Number(b.CORR_TIPO_PLANILLA) - Number(a.CORR_TIPO_PLANILLA));
	}

	// Qué hace: agrega o reemplaza en la grilla el registro recién guardado.
	protected override aplicarRegistroEnGrid(data: unknown, isAdd: boolean): void {
		if (!this.mttoGridKeyExpr || !data || typeof data !== 'object' || !Array.isArray(this.models)) {
			super.aplicarRegistroEnGrid(data, isAdd);
			return;
		}

		const record = this.fillData(data as PlaTipoPlanilla);
		const key = this.mttoGridKeyExpr as keyof PlaTipoPlanilla;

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

	// Qué hace: retira de la grilla el registro eliminado.
	protected override quitarRegistroDeGrid(keyValue: unknown): void {
		if (!this.mttoGridKeyExpr || !Array.isArray(this.models)) {
			super.quitarRegistroDeGrid(keyValue);
			return;
		}

		const key = this.mttoGridKeyExpr as keyof PlaTipoPlanilla;
		this.models = this.models.filter((item) => item?.[key] !== keyValue);
		this.refrescarGridTrasCarga(true);
	}

	// Qué hace: refresca la grilla después de un cambio en los datos.
	private refrescarGridTrasCarga(resetPage = false): void {
		setTimeout(() => {
			this.dataGrid?.refreshData(resetPage);
		}, 0);
	}

	// Qué hace: abre el registro seleccionado en modo consulta al hacer doble clic.
	override rowDblClick(e: any): void {
		const rowData = e?.data ?? e?.row?.data;
		if (rowData) {
			this.model = this.fillData(rowData);
			this.modelUpdate = this.fillData(rowData);
		}
		this.readOnly = true;
		this.incluirClasePartidaActual();
		this.incluirTablaActual();
		super.rowDblClick(e);
		setTimeout(() => {
			this.dataForm?.instance?.option('formData', this.model);
			this.bloquear();
		});
	}

	// Qué hace: prepara el registro seleccionado para editarlo desde el botón de la grilla.
	onEditClick(e: any): void {
		if (!e?.row?.data) {
			return;
		}

		this.model = this.fillData(e.row.data);
		this.readOnly = false;
		this.incluirClasePartidaActual();
		this.getCORR_TABLA();
		this.editarClick(e);
		setTimeout(() => {
			this.dataForm?.instance?.option('formData', this.model);
			this.habilitar();
		});
	}

	// Qué hace: inicia un registro nuevo de tipo de planilla.
	override nuevo(): void {
		if (!this.asegurarEmpresaSesion()) {
			return;
		}
		this.readOnly = false;
		super.nuevo();
		this.getCORR_TABLA();
		setTimeout(() => {
			this.dataForm?.instance?.option('formData', this.model);
		});
	}

	// Qué hace: guarda el tipo de planilla (crea o actualiza según corresponda).
	guardar(): void {
		const formData = this.dataForm?.instance?.option('formData');
		if (formData) {
			this.model = { ...this.model, ...formData };
		}

		const formValidation = this.dataForm?.instance?.validate();
		if (formValidation && !formValidation.isValid) {
			this.service.esValido(this.model, this.notifyFx.bind(this));
			return;
		}

		this.guardarMtto({
			esValido: () => this.service.esValido(this.model, this.notifyFx.bind(this)),
			insert: () => this.service.insert(this.model),
			update: () => this.service.update(this.model),
		});
	}

	// Qué hace: convierte un error de llave foránea al eliminar en una advertencia controlada.
	private convertirErrorMttoEnWarning<T>(request: Observable<T>): Observable<T> {
		return request.pipe(
			catchError((error: any) => {
				const mensaje = `${
					error?.ErrorMessage ?? error?.error?.ErrorMessage ?? error?.error?.message ?? error?.error ?? error?.message ?? error ?? ''
				}`;
				const normalizado = mensaje.toLowerCase();
				const tieneRelacion = [
					'foreign key',
					'reference constraint',
					'clave externa',
					'clave foránea',
					'llave foránea',
					'hijos',
					'registros relacionados',
					'registros asociados',
					'asociados',
				].some((texto) => normalizado.includes(texto));

				if (tieneRelacion) {
					return of({
						Result: false,
						ErrorCode: 2627,
						ErrorMessage: 'No se puede eliminar porque tiene registros relacionados.',
					} as T);
				}

				return throwError(() => error);
			})
		);
	}

	// Qué hace: descarta la edición y restaura el registro original en la grilla.
	override cancelar(): void {
		super.cancelar((item: any) => item.CORR_TIPO_PLANILLA === this.modelUpdate.CORR_TIPO_PLANILLA);
	}

	// Qué hace: elimina el registro seleccionado en la grilla.
	rowRemoving(e: any): void {
		this.rowRemovingMtto(e, {
			deleteFn: () =>
				this.convertirErrorMttoEnWarning(this.service.delete(this.fillParam(e.data.CORR_TIPO_PLANILLA))),
		});
	}

	// Qué hace: deja el formulario en solo lectura (modo consulta).
	override bloquear(): void {
		this.readOnly = true;
		this.dataForm.instance.getEditor('CORR_TIPO_PLANILLA')?.option('readOnly', true);
		this.camposEditables.forEach((campo) => this.dataForm.instance.getEditor(campo)?.option('readOnly', true));
	}

	// Qué hace: habilita los campos editables del formulario y deja el código en solo lectura.
	override habilitar(): void {
		this.readOnly = false;
		setTimeout(() => {
			this.dataForm.instance.getEditor('CORR_TIPO_PLANILLA')?.option('readOnly', true);
			this.camposEditables.forEach((campo) => this.dataForm.instance.getEditor(campo)?.option('readOnly', false));
		});
	}

	// Qué hace: coloca el foco en el nombre de la planilla.
	override setFocus(): void {
		setTimeout(() => {
			this.dataForm.instance.getEditor('NOMBRE_TIPO_PLANILLA')?.focus();
		});
	}
}
