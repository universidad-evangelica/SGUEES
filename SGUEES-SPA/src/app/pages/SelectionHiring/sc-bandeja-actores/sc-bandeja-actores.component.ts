import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import CustomStore from 'devextreme/data/custom_store';
import { confirm } from 'devextreme/ui/dialog';
import { catchError, forkJoin, lastValueFrom, of } from 'rxjs';

import { CBaseComponent } from 'src/app/FxAPI/CBaseComponent.component';
import { NotifyType } from 'src/app/shared/models/NotifyType';
import { AppInfoService } from 'src/app/shared/services/app-info.service';

import {
	ScBandejaActoresItem,
	ScBandejaActoresKpi,
	ScBandejaActoresTab,
	ScBandejaActoresTipo,
} from './models/sc-bandeja-actores-item';
import {
	BANDEJA_ACTORES_ESTADOS_REQUISICION,
	OPERACION_BANDEJA_ACTORES,
	ScBandejaActoresService,
} from './sc-bandeja-actores.service';

@Component({
  standalone: false,
	selector: 'app-sc-bandeja-actores',
	templateUrl: './sc-bandeja-actores.component.html',
	styleUrls: ['./sc-bandeja-actores.component.scss'],
})
export class ScBandejaActoresComponent extends CBaseComponent implements OnInit {
	models: any = [];

	selectedItem: ScBandejaActoresItem | null = null;
	panelOpen = false;
	panelTab: 'RESUMEN' | 'HISTORIAL' = 'RESUMEN';
	bitacoraLoading = false;
	accionEnCurso = false;

	popupObservacionVisible = false;
	popupObservacionTitulo = 'Observación';
	popupObservacionHint = 'Indique el motivo. La observación es obligatoria.';
	popupObservacionTexto = '';
	popupDetalleVisible = false;
	private observacionResolver: ((value: string | null) => void) | null = null;

	activeTab: ScBandejaActoresTab = 'REQUISICIONES';

	filtroEstado = 'TODOS';
	filtroUnidad = 'TODOS';
	filtroBusqueda = '';
	// Qué hace: Variables de enlace para los filtros de rango de fechas de la bandeja.
	// Cómo lo hace: Se definen como any para permitir null sin violar el tipo Date | number | string de dx-date-box en el template.
	fechaDesde: any = null;
	fechaHasta: any = null;

	kpis: ScBandejaActoresKpi[] = [];
	totalRequisicionesApi = 0;
	totalCandidatosApi = 0;
	totalMovimientosApi = 0;
	totalUnidadesApi = 0;

	readonly tabs: Array<{ id: ScBandejaActoresTab; label: string }> = [
		{ id: 'REQUISICIONES', label: 'Requisiciones' },
		{ id: 'CANDIDATOS', label: 'Candidatos' },
		{ id: 'MOVIMIENTOS', label: 'Movimientos' },
	];

	readonly estadosFiltroRequisicion: Array<{ VALUE: string; TEXT: string }> = [
		{ VALUE: 'TODOS', TEXT: 'Todos' },
		...BANDEJA_ACTORES_ESTADOS_REQUISICION.map((e) => ({
			VALUE: String(e.CORR_ESTADO_REQUISICION),
			TEXT: e.ESTADO_REQUISICION,
		})),
	];

	estadosFiltro: Array<{ VALUE: string; TEXT: string }> = this.estadosFiltroRequisicion;

	unidadesFiltro: Array<{ VALUE: string; TEXT: string }> = [{ VALUE: 'TODOS', TEXT: 'Todas' }];

	readonly remoteOperations = { paging: true, sorting: true, filtering: false };
	readonly pageSize = 15;
	readonly allowedPageSizes: (number | 'all')[] = [10, 15, 25, 50, 'all'];

	private requisicionesStore: CustomStore | null = null;
	private candidatosStore: CustomStore | null = null;
	private movimientosStore: CustomStore | null = null;

	// Qué hace: Almacena temporalmente el correlativo recibido por URL para auto-seleccionar la fila en la bandeja.
	// Cómo lo hace: Se asigna en procesarParametrosRuta y se consume en procesarAutoSeleccion al cargar los datos del grid.
	private autoSelectCorr: number | null = null;
	// Qué hace: Almacena la pestaña objetivo deducida a partir del tipo recibido por URL.
	// Cómo lo hace: Se valida contra REQUISICIONES, CANDIDATOS o MOVIMIENTOS para abrir la pestaña correcta.
	private autoSelectTipo: ScBandejaActoresTab | null = null;

	constructor(
		public override appInfoService: AppInfoService,
		public override router: ActivatedRoute,
		private navRouter: Router,
		private service: ScBandejaActoresService
	) {
		super(appInfoService, router);
	}

	ngOnInit(): void {
		this.procesarParametrosRuta();
		this.cargarUnidades();
		this.cargarKpis();
		this.cargarConteosPestanas();
		this.configurarDataSource();
	}

	get tabCounts(): Record<ScBandejaActoresTab, number> {
		return {
			REQUISICIONES: this.totalRequisicionesApi,
			CANDIDATOS: this.totalCandidatosApi,
			MOVIMIENTOS: this.totalMovimientosApi,
		};
	}

	get usaApiGrid(): boolean {
		return true;
	}

	get puedeDictaminar(): boolean {
		const item = this.selectedItem;
		return (
			!!item &&
			item.TIPO === 'CANDIDATO' &&
			item.ESTADO_CICLO_CANDIDATO === 'EN_SELECCION' &&
			item.ESTADO_DECISION === 'PENDIENTE'
		);
	}

	/** Devuelta (3): reenviar al flujo con ENVIAR(2), no APROBAR(3). */
	get puedeEnviarRequisicion(): boolean {
		const item = this.selectedItem;
		return !!item && item.TIPO === 'REQUISICION' && Number(item.CORR_ESTADO_REQUISICION) === 3;
	}

	/** En Aprobación (2): decisión del autorizador (JU/GG) — Aprobar / Devolver / Rechazar. */
	get puedeAutorizarRequisicion(): boolean {
		const item = this.selectedItem;
		return !!item && item.TIPO === 'REQUISICION' && Number(item.CORR_ESTADO_REQUISICION) === 2;
	}

	get puedeAutorizarMovimiento(): boolean {
		return this.selectedItem?.TIPO === 'MOVIMIENTO';
	}

	seleccionarTab(tab: ScBandejaActoresTab): void {
		this.activeTab = tab;
		this.filtroEstado = 'TODOS';
		this.estadosFiltro =
			tab === 'REQUISICIONES' ? this.estadosFiltroRequisicion : [{ VALUE: 'TODOS', TEXT: 'Todos' }];
		this.configurarDataSource();
	}

	buscar(): void {
		this.configurarDataSource();
	}

	limpiarFiltros(): void {
		this.filtroEstado = 'TODOS';
		this.filtroUnidad = 'TODOS';
		this.filtroBusqueda = '';
		this.fechaDesde = null;
		this.fechaHasta = null;
		this.configurarDataSource();
	}

	onFocusedRowChanged(e: any): void {
		const rowData = e?.row?.data as ScBandejaActoresItem | undefined;
		if (rowData) {
			this.abrirPanel(rowData);
		}
	}

	onRowClick(e: any): void {
		const item = e?.data as ScBandejaActoresItem | undefined;
		if (item) {
			this.abrirPanel(item);
		}
	}

	abrirPanel(item: ScBandejaActoresItem): void {
		this.selectedItem = { ...item, HISTORIAL: item.HISTORIAL ? [...item.HISTORIAL] : [] };
		this.panelOpen = true;
		this.panelTab = 'RESUMEN';

		if (item.TIPO === 'REQUISICION' && item.CORR_REQUISICION_PERSONAL) {
			this.cargarBitacoraRequisicion(item.CORR_REQUISICION_PERSONAL, 101);
		}
		if (item.TIPO === 'MOVIMIENTO' && item.CORR_MOVIMIENTO_PERSONAL) {
			this.cargarBitacoraRequisicion(item.CORR_MOVIMIENTO_PERSONAL, 103);
		}
	}

	cerrarPanel(): void {
		this.panelOpen = false;
		this.selectedItem = null;
		this.bitacoraLoading = false;
	}

	setPanelTab(tab: 'RESUMEN' | 'HISTORIAL'): void {
		this.panelTab = tab;
	}

	// Qué hace: Abre el modal de detalle del registro sin salir de la bandeja.
	// Cómo lo hace: Fija el ítem seleccionado (grilla o panel) y muestra el dx-popup de vista rápida.
	accionVerDetalle(item?: ScBandejaActoresItem, e?: { event?: Event }): void {
		e?.event?.stopPropagation();
		if (item) {
			this.selectedItem = { ...item, HISTORIAL: item.HISTORIAL ? [...item.HISTORIAL] : [] };
		}
		if (!this.selectedItem) {
			return;
		}
		this.popupDetalleVisible = true;
	}

	tituloDetalleModal(): string {
		if (this.selectedItem?.TIPO === 'CANDIDATO') {
			return 'Detalle del candidato:';
		}
		if (this.selectedItem?.TIPO === 'MOVIMIENTO') {
			return 'Detalle del movimiento:';
		}
		return 'Detalle de la requisición:';
	}

	// Qué hace: Calcula el texto de plazas disponibles para el modal de detalle.
	getPlazasDisponiblesText(): string {
		const total = Number(this.selectedItem?.CANTIDAD_PLAZAS) || 0;
		const cubiertas = Number(this.selectedItem?.PLAZAS_CUBIERTAS) || 0;
		const disponibles = Math.max(0, total - cubiertas);
		if (disponibles === 1) {
			return '1 plaza disponible';
		}
		if (disponibles > 1) {
			return `${disponibles} plazas disponibles`;
		}
		return total > 0 ? 'Plazas cubiertas' : '—';
	}

	// Qué hace: Calcula el porcentaje de plazas cubiertas para la barra del modal.
	getPorcentajePlazas(): number {
		const total = Number(this.selectedItem?.CANTIDAD_PLAZAS) || 0;
		const cubiertas = Number(this.selectedItem?.PLAZAS_CUBIERTAS) || 0;
		if (total <= 0) {
			return 0;
		}
		return Math.min(100, Math.round((cubiertas / total) * 100));
	}

	accionVerFlujo(): void {
		this.panelTab = 'HISTORIAL';
	}

	async accionEnviar(): Promise<void> {
		if (!this.puedeEnviarRequisicion) {
			return;
		}
		await this.ejecutarAutoriza(OPERACION_BANDEJA_ACTORES.ENVIAR, 'Enviar a aprobación');
	}

	async accionAprobar(): Promise<void> {
		if (this.selectedItem?.TIPO === 'MOVIMIENTO') {
			await this.ejecutarAutorizaMovimiento(OPERACION_BANDEJA_ACTORES.APROBAR, 'Aprobar movimiento');
			return;
		}
		if (!this.puedeAutorizarRequisicion) {
			this.notifyFx(
				'Solo se puede aprobar una requisición en estado En Aprobación. Si está Observada, use Enviar.',
				NotifyType.Warning,
				{ raw: true }
			);
			return;
		}
		await this.ejecutarAutoriza(OPERACION_BANDEJA_ACTORES.APROBAR, 'Aprobar requisición');
	}

	async accionDevolver(): Promise<void> {
		if (this.selectedItem?.TIPO === 'MOVIMIENTO') {
			await this.ejecutarAutorizaMovimiento(OPERACION_BANDEJA_ACTORES.DEVOLVER, 'Movimiento con observaciones');
			return;
		}
		if (!this.puedeAutorizarRequisicion) {
			return;
		}
		await this.ejecutarAutoriza(OPERACION_BANDEJA_ACTORES.DEVOLVER, 'Requisición con observaciones');
	}

	async accionRechazar(): Promise<void> {
		if (this.selectedItem?.TIPO === 'MOVIMIENTO') {
			await this.ejecutarAutorizaMovimiento(OPERACION_BANDEJA_ACTORES.RECHAZAR, 'Rechazar movimiento');
			return;
		}
		if (!this.puedeAutorizarRequisicion) {
			return;
		}
		await this.ejecutarAutoriza(OPERACION_BANDEJA_ACTORES.RECHAZAR, 'Rechazar requisición');
	}

	async accionDictamen(aplica: boolean): Promise<void> {
		if (!this.puedeDictaminar || !this.selectedItem || this.accionEnCurso) {
			return;
		}

		const item = this.selectedItem;
		let observacion: string | undefined;

		if (!aplica) {
			observacion = await this.pedirObservacion(
				'Rechazado',
				'Indique el motivo. La observación es obligatoria para rechazar al candidato.'
			);
			if (observacion == null) {
				return;
			}
			if (!observacion.trim()) {
				this.notifyFx('La observación es obligatoria para rechazar al candidato.', NotifyType.Warning, {
					raw: true,
				});
				return;
			}
		} else {
			const ok = await confirm(
				`¿Confirma seleccionar a ${item.NOMBRE_CANDIDATO || item.CODIGO} para ejecutar movimiento de personal?`,
				'Ejecutar movimiento de personal'
			);
			if (!ok) {
				return;
			}
		}

		this.accionEnCurso = true;
		try {
			const response = await lastValueFrom(
				this.service.decideCandidato({
					CORR_REQUISICION_PERSONAL: item.CORR_REQUISICION_PERSONAL || 0,
					CORR_SOLICITUD_EMPLEO: item.CORR_SOLICITUD_EMPLEO || 0,
					CORR_EXPEDIENTE_CANDIDATO: item.CORR_EXPEDIENTE_CANDIDATO || 0,
					ESTADO_DECISION: aplica ? 'APLICA' : 'NO_APLICA',
					OBSERVACION_DECISION: observacion,
				})
			);

			if (!response.Result) {
				this.notifyFx(
					response.ErrorMessage || 'No se pudo registrar el dictamen.',
					NotifyType.Error,
					{ raw: true }
				);
				return;
			}

			this.notifyFx(
				aplica
					? 'Candidato seleccionado para movimiento de personal.'
					: 'Candidato registrado como rechazado.',
				NotifyType.Success,
				{ raw: true }
			);
			this.cerrarPanel();
			this.cargarKpis();
			this.cargarUnidades();
			this.configurarDataSource();
		} catch (error: any) {
			const msg =
				error?.error?.ErrorMessage || error?.message || 'Error al registrar el dictamen.';
			this.notifyFx(msg, NotifyType.Error, {
				raw: true,
			});
		} finally {
			this.accionEnCurso = false;
		}
	}

	tipoLabel(tipo: ScBandejaActoresTipo, _item?: ScBandejaActoresItem | null): string {
		if (tipo === 'REQUISICION') {
			return 'Requisición';
		}
		if (tipo === 'MOVIMIENTO') {
			return 'Movimiento';
		}
		return 'Candidato';
	}

	tipoIcon(tipo: ScBandejaActoresTipo, _item?: ScBandejaActoresItem | null): string {
		if (tipo === 'REQUISICION') {
			return 'doc';
		}
		if (tipo === 'MOVIMIENTO') {
			return 'group';
		}
		return 'user';
	}

	estadoChipClass(item: ScBandejaActoresItem): string {
		return `bandeja-estado-chip bandeja-estado--${item.ESTADO_TONE || 'borrador'}`;
	}

	formatSalario(valor?: number): string {
		if (valor == null || isNaN(Number(valor))) {
			return '—';
		}
		return new Intl.NumberFormat('es-SV', {
			style: 'currency',
			currency: 'USD',
			minimumFractionDigits: 2,
		}).format(Number(valor));
	}

	formatFecha(valor?: string | Date): string {
		if (!valor) {
			return '—';
		}
		const d = valor instanceof Date ? valor : new Date(valor);
		if (isNaN(d.getTime())) {
			return String(valor);
		}
		const dd = String(d.getDate()).padStart(2, '0');
		const mm = String(d.getMonth() + 1).padStart(2, '0');
		const yyyy = d.getFullYear();
		const hh = String(d.getHours()).padStart(2, '0');
		const mi = String(d.getMinutes()).padStart(2, '0');
		if (hh === '00' && mi === '00') {
			return `${dd}/${mm}/${yyyy}`;
		}
		return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
	}

	private async ejecutarAutoriza(operacion: number, titulo: string): Promise<void> {
		if (!this.selectedItem || this.selectedItem.TIPO !== 'REQUISICION' || this.accionEnCurso) {
			return;
		}

		const item = this.selectedItem;
		const codigo = item.CODIGO || String(item.CORR_REQUISICION_PERSONAL || '');
		const textoDefault =
			operacion === OPERACION_BANDEJA_ACTORES.ENVIAR
				? `Se envió la requisición ${codigo} a aprobación.`
				: operacion === OPERACION_BANDEJA_ACTORES.APROBAR
					? `Se aprobó la requisición ${codigo}.`
					: operacion === OPERACION_BANDEJA_ACTORES.DEVOLVER
						? `Se envió con observaciones la requisición ${codigo}.`
						: `Se rechazó la requisición ${codigo}.`;

		const observacionCapturada = await this.pedirObservacion(
			titulo,
			operacion === OPERACION_BANDEJA_ACTORES.ENVIAR
				? 'Puede indicar un comentario al reenviar. Si lo deja vacío se usará el texto automático.'
				: 'Puede indicar un comentario. Si lo deja vacío se usará el texto automático.'
		);
		if (observacionCapturada == null) {
			return;
		}

		const observacion = observacionCapturada.trim() || textoDefault;

		this.accionEnCurso = true;
		try {
			const response = await lastValueFrom(
				this.service.autorizaRequisicion({
					CORR_REQUISICION_PERSONAL: item.CORR_REQUISICION_PERSONAL || 0,
					OPERACION: operacion,
					OBSERVACION: observacion,
					CORR_UNIDAD_DOCUMENTO: null,
				})
			);

			if (!response.Result) {
				this.notifyFx(
					response.ErrorMessage || 'No se pudo ejecutar la operación de flujo.',
					NotifyType.Error,
					{ raw: true }
				);
				return;
			}

			this.notifyFx(response.ErrorMessage || 'Operación ejecutada correctamente.', NotifyType.Success, {
				raw: true,
			});
			this.cerrarPanel();
			this.cargarKpis();
			this.cargarUnidades();
			this.configurarDataSource();
		} catch (error: any) {
			const msg =
				error?.error?.ErrorMessage ||
				error?.message ||
				'Error al autorizar la requisición.';
			this.notifyFx(msg, NotifyType.Error, { raw: true });
		} finally {
			this.accionEnCurso = false;
		}
	}

	private async ejecutarAutorizaMovimiento(operacion: number, titulo: string): Promise<void> {
		if (!this.selectedItem || this.selectedItem.TIPO !== 'MOVIMIENTO' || this.accionEnCurso) {
			return;
		}

		const item = this.selectedItem;
		const observacion = await this.pedirObservacion(
			titulo,
			'Indique la observación. Es obligatoria para el flujo del movimiento.'
		);
		if (observacion == null) {
			return;
		}
		if (!observacion.trim()) {
			this.notifyFx('La observación es obligatoria.', NotifyType.Warning, { raw: true });
			return;
		}

		this.accionEnCurso = true;
		try {
			const response = await lastValueFrom(
				this.service.autorizaMovimiento({
					CORR_MOVIMIENTO_PERSONAL: item.CORR_MOVIMIENTO_PERSONAL || 0,
					OPERACION: operacion,
					OBSERVACION: observacion,
				})
			);

			if (!response.Result) {
				this.notifyFx(
					response.ErrorMessage || 'No se pudo ejecutar la operación de flujo.',
					NotifyType.Error,
					{ raw: true }
				);
				return;
			}

			this.notifyFx(response.ErrorMessage || 'Operación ejecutada correctamente.', NotifyType.Success, {
				raw: true,
			});
			this.cerrarPanel();
			this.cargarKpis();
			this.configurarDataSource();
		} catch (error: any) {
			const msg =
				error?.error?.ErrorMessage ||
				error?.message ||
				'Error al autorizar el movimiento.';
			this.notifyFx(msg, NotifyType.Error, { raw: true });
		} finally {
			this.accionEnCurso = false;
		}
	}

	private pedirObservacion(titulo: string, hint?: string): Promise<string | null> {
		this.popupObservacionTitulo = titulo;
		this.popupObservacionHint =
			hint || 'Puede indicar un comentario. Si lo deja vacío se usará el texto automático.';
		this.popupObservacionTexto = '';
		this.popupObservacionVisible = true;

		return new Promise((resolve) => {
			this.observacionResolver = resolve;
		});
	}

	confirmarPopupObservacion(): void {
		const texto = this.popupObservacionTexto ?? '';
		const resolve = this.observacionResolver;
		this.observacionResolver = null;
		this.popupObservacionVisible = false;
		this.popupObservacionTexto = '';
		resolve?.(texto);
	}

	cancelarPopupObservacion(): void {
		if (!this.observacionResolver) {
			this.popupObservacionVisible = false;
			return;
		}
		const resolve = this.observacionResolver;
		this.observacionResolver = null;
		this.popupObservacionVisible = false;
		this.popupObservacionTexto = '';
		resolve(null);
	}

	private configurarDataSource(): void {
		this.cerrarPanel();

		if (this.activeTab === 'REQUISICIONES') {
			this.candidatosStore = null;
			this.movimientosStore = null;
			this.requisicionesStore = this.crearRequisicionesStore();
			this.models = this.requisicionesStore;
			return;
		}

		if (this.activeTab === 'MOVIMIENTOS') {
			this.requisicionesStore = null;
			this.candidatosStore = null;
			this.movimientosStore = this.crearMovimientosStore();
			this.models = this.movimientosStore;
			return;
		}

		this.requisicionesStore = null;
		this.movimientosStore = null;
		this.candidatosStore = this.crearCandidatosStore();
		this.models = this.candidatosStore;
	}

	private crearRequisicionesStore(): CustomStore {
		return new CustomStore({
			key: 'ID',
			loadMode: 'processed',
			cacheRawData: false,
			load: async (loadOptions: any) => {
				try {
					const { page, pageSize, sortField, sortDesc } = this.parseLoadOptions(
						loadOptions,
						'FECHA_NOTIFICACION',
						(sel) => this.mapSortFieldRequisicion(sel)
					);

					const corrEstado =
						this.filtroEstado !== 'TODOS' && !isNaN(Number(this.filtroEstado))
							? Number(this.filtroEstado)
							: 0;
					const corrUnidad =
						this.filtroUnidad !== 'TODOS' && !isNaN(Number(this.filtroUnidad))
							? Number(this.filtroUnidad)
							: 0;

					const response = await lastValueFrom(
						this.service.getRequisiciones({
							PAGE: page,
							PAGE_SIZE: pageSize,
							SORT_FIELD: sortField,
							SORT_DESC: sortDesc,
							CORR_ESTADO_REQUISICION: corrEstado > 0 ? corrEstado : undefined,
							CORR_UNIDAD: corrUnidad > 0 ? corrUnidad : undefined,
							FECHA_DESDE: this.fechaDesde,
							FECHA_HASTA: this.fechaHasta,
							BUSQUEDA: this.filtroBusqueda?.trim() || undefined,
						})
					);

					if (!response.Result) {
						throw new Error(response.ErrorMessage || 'No se pudieron cargar las requisiciones.');
					}

					const rows = (response.Data || []).map((r: any) =>
						this.service.mapRequisicionToBandejaItem(r)
					);
					this.totalRequisicionesApi = response.RowsAffected || rows.length;
					this.recalcularKpisLocal();
					this.procesarAutoSeleccionRequisicion(rows);

					return {
						data: rows,
						totalCount: response.RowsAffected || rows.length,
					};
				} catch (error: any) {
					this.notifyFx(
						error?.message || 'Error al consultar requisiciones pendientes.',
						NotifyType.Error,
						{ raw: true }
					);
					throw error;
				}
			},
		});
	}

	private crearCandidatosStore(): CustomStore {
		return new CustomStore({
			key: 'ID',
			loadMode: 'processed',
			cacheRawData: false,
			load: async (loadOptions: any) => {
				try {
					const { page, pageSize, sortField, sortDesc } = this.parseLoadOptions(
						loadOptions,
						'FECHA_GENERACION',
						(sel) => this.mapSortFieldCandidato(sel)
					);

					const corrUnidad =
						this.filtroUnidad !== 'TODOS' && !isNaN(Number(this.filtroUnidad))
							? Number(this.filtroUnidad)
							: 0;

					const response = await lastValueFrom(
						this.service.getCandidatos({
							PAGE: page,
							PAGE_SIZE: pageSize,
							SORT_FIELD: sortField,
							SORT_DESC: sortDesc,
							CORR_UNIDAD: corrUnidad > 0 ? corrUnidad : undefined,
							FECHA_DESDE: this.fechaDesde,
							FECHA_HASTA: this.fechaHasta,
							BUSQUEDA: this.filtroBusqueda?.trim() || undefined,
						})
					);

					if (!response.Result) {
						throw new Error(response.ErrorMessage || 'No se pudieron cargar los candidatos.');
					}

					const rows = (response.Data || []).map((r: any) =>
						this.service.mapCandidatoToBandejaItem(r)
					);
					this.totalCandidatosApi = response.RowsAffected || rows.length;
					this.recalcularKpisLocal();
					this.procesarAutoSeleccionCandidato(rows);

					return {
						data: rows,
						totalCount: response.RowsAffected || rows.length,
					};
				} catch (error: any) {
					this.notifyFx(
						error?.message || 'Error al consultar candidatos pendientes.',
						NotifyType.Error,
						{ raw: true }
					);
					throw error;
				}
			},
		});
	}

	private crearMovimientosStore(): CustomStore {
		return new CustomStore({
			key: 'ID',
			loadMode: 'processed',
			cacheRawData: false,
			load: async (loadOptions: any) => {
				try {
					const { page, pageSize, sortField, sortDesc } = this.parseLoadOptions(
						loadOptions,
						'FECHA_NOTIFICACION',
						(sel) => this.mapSortFieldMovimiento(sel)
					);

					const corrUnidad =
						this.filtroUnidad !== 'TODOS' && !isNaN(Number(this.filtroUnidad))
							? Number(this.filtroUnidad)
							: 0;

					const response = await lastValueFrom(
						this.service.getMovimientos({
							PAGE: page,
							PAGE_SIZE: pageSize,
							SORT_FIELD: sortField,
							SORT_DESC: sortDesc,
							CORR_UNIDAD: corrUnidad > 0 ? corrUnidad : undefined,
							FECHA_DESDE: this.fechaDesde,
							FECHA_HASTA: this.fechaHasta,
							BUSQUEDA: this.filtroBusqueda?.trim() || undefined,
						})
					);

					if (!response.Result) {
						throw new Error(response.ErrorMessage || 'No se pudieron cargar los movimientos.');
					}

					const rows = (response.Data || []).map((r: any) =>
						this.service.mapMovimientoToBandejaItem(r)
					);
					this.totalMovimientosApi = response.RowsAffected || rows.length;
					this.recalcularKpisLocal();
					this.procesarAutoSeleccionMovimiento(rows);

					return {
						data: rows,
						totalCount: response.RowsAffected || rows.length,
					};
				} catch (error: any) {
					this.notifyFx(
						error?.message || 'Error al consultar movimientos pendientes.',
						NotifyType.Error,
						{ raw: true }
					);
					throw error;
				}
			},
		});
	}

	private parseLoadOptions(
		loadOptions: any,
		defaultSort: string,
		mapSort: (selector: string | undefined) => string
	): { page: number; pageSize: number; sortField: string; sortDesc: boolean } {
		const take = loadOptions?.take;
		const skip = loadOptions?.skip ?? 0;
		const pageSize = take == null ? 0 : take;
		const page = pageSize > 0 ? Math.floor(skip / pageSize) + 1 : 1;

		let sortField = defaultSort;
		let sortDesc = true;
		const sort = loadOptions?.sort;
		if (Array.isArray(sort) && sort.length > 0) {
			const s0 = sort[0];
			const selector = typeof s0 === 'string' ? s0 : s0?.selector;
			sortField = mapSort(selector);
			sortDesc = typeof s0 === 'object' ? !!s0.desc : false;
		}

		return { page, pageSize, sortField, sortDesc };
	}

	private mapSortFieldRequisicion(selector: string | undefined): string {
		switch (selector) {
			case 'CODIGO':
			case 'ID':
				return 'CORR_REQUISICION_PERSONAL';
			case 'DESCRIPCION':
				return 'NOMBRE_PUESTO';
			case 'SUBTITULO':
				return 'NOMBRE_UNIDAD';
			case 'SOLICITANTE':
				return 'NOMBRE_SOLICITANTE';
			case 'ESTADO':
				return 'CORR_ESTADO_REQUISICION';
			case 'FECHA':
				return 'FECHA_NOTIFICACION';
			default:
				return 'FECHA_NOTIFICACION';
		}
	}

	private mapSortFieldCandidato(selector: string | undefined): string {
		switch (selector) {
			case 'CODIGO':
			case 'ID':
				return 'CORR_EXPEDIENTE_CANDIDATO';
			case 'DESCRIPCION':
				return 'NOMBRE_PERSONA';
			case 'SUBTITULO':
				return 'NOMBRE_UNIDAD';
			case 'SOLICITANTE':
				return 'NOMBRE_SOLICITANTE';
			case 'FECHA':
				return 'FECHA_GENERACION';
			default:
				return 'FECHA_GENERACION';
		}
	}

	private mapSortFieldMovimiento(selector: string | undefined): string {
		switch (selector) {
			case 'CODIGO':
			case 'ID':
				return 'CORR_MOVIMIENTO_PERSONAL';
			case 'DESCRIPCION':
				return 'NOMBRE_COMPLETO';
			case 'FECHA':
				return 'FECHA_ELABORACION';
			default:
				return 'FECHA_NOTIFICACION';
		}
	}

	private cargarBitacoraRequisicion(corr: number, tipoDocumento = 101): void {
		this.bitacoraLoading = true;
		this.service.getBitacoraRequisicion(corr, tipoDocumento).subscribe({
			next: (response) => {
				this.bitacoraLoading = false;
				const coincide =
					this.selectedItem &&
					(tipoDocumento === 103
						? this.selectedItem.CORR_MOVIMIENTO_PERSONAL === corr
						: this.selectedItem.CORR_REQUISICION_PERSONAL === corr);
				if (!coincide) {
					return;
				}
				if (!response.Result) {
					this.notifyFx(
						response.ErrorMessage || 'No se pudo cargar la bitácora.',
						NotifyType.Warning,
						{ raw: true }
					);
					return;
				}
				this.selectedItem = {
					...this.selectedItem,
					HISTORIAL: this.service.mapBitacoraToHistorial(response.Data || []),
				};
			},
			error: () => {
				this.bitacoraLoading = false;
				this.notifyFx('Error al cargar bitácora de la requisición.', NotifyType.Error, {
					raw: true,
				});
			},
		});
	}

	private cargarUnidades(): void {
		this.service.getUnidades().subscribe({
			next: (response) => {
				if (!response.Result) {
					return;
				}
				const rows = (response.Data || []) as Array<{ CORR_UNIDAD: number; NOMBRE_UNIDAD: string }>;
				this.totalUnidadesApi = rows.length;
				this.unidadesFiltro = [
					{ VALUE: 'TODOS', TEXT: 'Todas' },
					...rows.map((u) => ({
						VALUE: String(u.CORR_UNIDAD),
						TEXT: u.NOMBRE_UNIDAD || String(u.CORR_UNIDAD),
					})),
				];
				this.recalcularKpisLocal();
			},
		});
	}

	private cargarKpis(): void {
		this.service.getKpis().subscribe({
			next: (response) => {
				if (!response.Result || !response.Data) {
					return;
				}
				const data = response.Data as any;
				this.totalRequisicionesApi = Number(data.TOTAL_REQUISICIONES) || 0;
				this.totalCandidatosApi = Number(data.TOTAL_CANDIDATOS) || 0;
				this.totalMovimientosApi = Number(data.TOTAL_MOVIMIENTOS) || 0;
				this.totalUnidadesApi = Number(data.TOTAL_UNIDADES) || this.totalUnidadesApi;
				this.recalcularKpisLocal();
			},
		});
	}

	// Qué hace: Precarga los conteos de Candidatos y Movimientos al iniciar la bandeja sin esperar a que el usuario abra cada pestaña.
	// Cómo lo hace: Dispara getCandidatos y getMovimientos en paralelo con PAGE_SIZE 1 vía forkJoin y actualiza los totales y KPIs locales.
	private cargarConteosPestanas(): void {
		forkJoin({
			candidatos: this.service
				.getCandidatos({ PAGE: 1, PAGE_SIZE: 1 })
				.pipe(catchError(() => of(null))),
			movimientos: this.service
				.getMovimientos({ PAGE: 1, PAGE_SIZE: 1 })
				.pipe(catchError(() => of(null))),
		}).subscribe(({ candidatos, movimientos }) => {
			if (candidatos?.Result) {
				const rows = Array.isArray(candidatos.Data) ? candidatos.Data : [];
				this.totalCandidatosApi = candidatos.RowsAffected || rows.length;
			}
			if (movimientos?.Result) {
				const rows = Array.isArray(movimientos.Data) ? movimientos.Data : [];
				this.totalMovimientosApi = movimientos.RowsAffected || rows.length;
			}
			this.recalcularKpisLocal();
		});
	}

	// Qué hace: Lee parámetros de la URL (ruta amigable /REQ-29 o query params ?corr=29) para posicionar la bandeja en el registro indicado.
	// Cómo lo hace: Analiza ActivatedRoute.snapshot.paramMap y queryParamMap, determina el tab y prepara la auto-selección de la fila.
	private procesarParametrosRuta(): void {
		const codigoParam =
			this.router.snapshot.paramMap.get('codigo') ||
			this.router.snapshot.params?.['codigo'] ||
			this.router.parent?.snapshot.paramMap.get('codigo');

		let corr = 0;
		let tab: ScBandejaActoresTab = 'REQUISICIONES';

		if (codigoParam) {
			const upper = codigoParam.trim().toUpperCase();
			if (upper.startsWith('MOV-')) {
				tab = 'MOVIMIENTOS';
				corr = Number(upper.replace('MOV-', '')) || 0;
			} else if (upper.startsWith('CAN-') || upper.startsWith('SOL-')) {
				tab = 'CANDIDATOS';
				corr = Number(upper.replace(/^(CAN|SOL)-/, '')) || 0;
			} else if (upper.startsWith('REQ-')) {
				tab = 'REQUISICIONES';
				corr = Number(upper.replace('REQ-', '')) || 0;
			} else if (!isNaN(Number(upper))) {
				tab = 'REQUISICIONES';
				corr = Number(upper) || 0;
			}
		}

		// Compatibilidad hacia atrás con query parameters (?corr=29&tipo=REQUISICION)
		if (corr <= 0) {
			const corrQuery = this.router.snapshot.queryParamMap.get('corr');
			const tipoQuery = (this.router.snapshot.queryParamMap.get('tipo') || '').toUpperCase();
			if (corrQuery && !isNaN(Number(corrQuery)) && Number(corrQuery) > 0) {
				corr = Number(corrQuery);
				if (tipoQuery === 'MOVIMIENTO' || tipoQuery === 'MOVIMIENTOS') {
					tab = 'MOVIMIENTOS';
				} else if (tipoQuery === 'CANDIDATO' || tipoQuery === 'CANDIDATOS') {
					tab = 'CANDIDATOS';
				} else {
					tab = 'REQUISICIONES';
				}
			}
		}

		if (corr > 0) {
			this.autoSelectCorr = corr;
			this.autoSelectTipo = tab;
			this.activeTab = tab;
			this.estadosFiltro =
				tab === 'REQUISICIONES' ? this.estadosFiltroRequisicion : [{ VALUE: 'TODOS', TEXT: 'Todos' }];
		}
	}

	// Qué hace: Normaliza la barra de direcciones del navegador a la ruta base /sc-bandeja-actores manteniendo la vista activa.
	// Cómo lo hace: Navega a /sc-bandeja-actores con replaceUrl: true para ocultar el /REQ-29 o queryParams sin recargar la página.
	private limpiarUrlNavegador(): void {
		this.autoSelectCorr = null;
		this.autoSelectTipo = null;
		void this.navRouter.navigate(['/sc-bandeja-actores'], {
			replaceUrl: true,
		});
	}

	// Qué hace: Auto-selecciona la requisición especificada por parámetro de URL y abre su panel lateral de detalle.
	// Cómo lo hace: Busca la fila coincidente por CORR_REQUISICION_PERSONAL, abre el panel de detalles y limpia la URL del navegador.
	private procesarAutoSeleccionRequisicion(rows: ScBandejaActoresItem[]): void {
		if (!this.autoSelectCorr || this.autoSelectTipo !== 'REQUISICIONES') {
			return;
		}

		const corrBuscado = this.autoSelectCorr;
		const target = rows.find((r) => r.CORR_REQUISICION_PERSONAL === corrBuscado);
		this.limpiarUrlNavegador();

		if (target) {
			setTimeout(() => {
				this.abrirPanel(target);
			}, 100);
		}
	}

	// Qué hace: Auto-selecciona el candidato especificado por parámetro de URL y abre su panel lateral de detalle.
	// Cómo lo hace: Busca la fila coincidente por expediente, solicitud o requisición, abre el panel y limpia la URL del navegador.
	private procesarAutoSeleccionCandidato(rows: ScBandejaActoresItem[]): void {
		if (!this.autoSelectCorr || this.autoSelectTipo !== 'CANDIDATOS') {
			return;
		}

		const corrBuscado = this.autoSelectCorr;
		const target = rows.find(
			(r) =>
				r.CORR_EXPEDIENTE_CANDIDATO === corrBuscado ||
				r.CORR_SOLICITUD_EMPLEO === corrBuscado ||
				r.CORR_REQUISICION_PERSONAL === corrBuscado
		);
		this.limpiarUrlNavegador();

		if (target) {
			setTimeout(() => {
				this.abrirPanel(target);
			}, 100);
		}
	}

	// Qué hace: Auto-selecciona el movimiento de personal especificado por parámetro de URL y abre su panel lateral de detalle.
	// Cómo lo hace: Busca la fila coincidente por CORR_MOVIMIENTO_PERSONAL, abre el panel de detalles y limpia la URL del navegador.
	private procesarAutoSeleccionMovimiento(rows: ScBandejaActoresItem[]): void {
		if (!this.autoSelectCorr || this.autoSelectTipo !== 'MOVIMIENTOS') {
			return;
		}

		const corrBuscado = this.autoSelectCorr;
		const target = rows.find((r) => r.CORR_MOVIMIENTO_PERSONAL === corrBuscado);
		this.limpiarUrlNavegador();

		if (target) {
			setTimeout(() => {
				this.abrirPanel(target);
			}, 100);
		}
	}

	private recalcularKpisLocal(): void {
		this.kpis = [
			{
				KEY: 'TOT',
				LABEL: 'Total pendientes',
				VALUE: this.totalRequisicionesApi + this.totalCandidatosApi + this.totalMovimientosApi,
				SUBLABEL: 'Requieren mi acción',
				TONE: 'warning',
				ICON: 'warning',
			},
			{
				KEY: 'REQ',
				LABEL: 'Requisiciones por autorizar',
				VALUE: this.totalRequisicionesApi,
				SUBLABEL: 'Notificación pendiente',
				TONE: 'info',
				ICON: 'doc',
			},
			{
				KEY: 'CAN',
				LABEL: 'Candidatos por dictaminar',
				VALUE: this.totalCandidatosApi,
				SUBLABEL: 'Jefatura de unidad',
				TONE: 'default',
				ICON: 'user',
			},
			{
				KEY: 'MOV',
				LABEL: 'Movimientos por autorizar',
				VALUE: this.totalMovimientosApi,
				SUBLABEL: 'Ascenso y traslado',
				TONE: 'info',
				ICON: 'group',
			},
			{
				KEY: 'UNI',
				LABEL: 'Unidades involucradas',
				VALUE: this.totalUnidadesApi,
				SUBLABEL: 'Ámbito de mis pendientes',
				TONE: 'success',
				ICON: 'hierarchy',
			},
		];
	}
}
