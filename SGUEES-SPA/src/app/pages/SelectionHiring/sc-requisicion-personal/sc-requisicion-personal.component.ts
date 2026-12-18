import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { DomSanitizer, SafeResourceUrl, SafeUrl } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError, take } from 'rxjs/operators';
import { MessageService } from 'primeng/api'; //Import para usar PrimeNG Toast
import { confirm } from 'devextreme/ui/dialog';
import { DxFormComponent } from 'devextreme-angular';
import { CBaseComponent } from 'src/app/FxAPI/CBaseComponent.component';
import { BarraMttoCombox } from 'src/app/layouts/barra-data-mtto/barra-data-mtto.component';
import { NotifyType } from 'src/app/shared/models/NotifyType';
import { UpdateType } from 'src/app/shared/models/UpdateType.enum';
import { AppInfoService } from 'src/app/shared/services/app-info.service';
import { AuthService } from 'src/app/shared/services/auth.service';

import { ScRequisicionPersonal, OPERACION_FLUJO_REQUISICION } from './models/sc-requisicion-personal';
import { ScRequisicionPersonalCandidato } from './models/sc-requisicion-personal-candidato';
import { ScExpedienteEntrevista } from '../sc-expediente-candidato/sc-expediente-entrevista/models/sc-expediente-entrevista';
import { ScExpedienteEntrevistaDocumento } from '../sc-expediente-candidato/sc-expediente-entrevista/sc-expediente-entrevista-documento/models/sc-expediente-entrevista-documento';
import { ScExpedienteDocumento } from '../sc-expediente-candidato/sc-expediente-documento/models/sc-expediente-documento';
import {
	ScPersonaCompetencia,
	ScPersonaDatos,
	ScPersonaEstudio,
	ScPersonaExperiencia,
	ScPersonaFamiliar,
	ScPersonaFamiliarUees,
	ScPersonaHijo,
	ScPersonaIdioma,
} from '../sc-solicitud-empleo/models/sc-persona-datos';
import { ScSolicitudEmpleoService } from '../sc-solicitud-empleo/sc-solicitud-empleo.service';

import { ScRequisicionPersonalService } from './sc-requisicion-personal.service';
import { ScRequisicionObservadoresService } from '../sc-requisicion-observadores/sc-requisicion-observadores.service';

import { environment } from 'src/environments/environment';
import {
	SELECTION_HIRING_RPT,
	SELECTION_HIRING_RPT_MESSAGE_SOURCE,
	buildSelectionHiringRptUrl,
	resolveSelectionHiringFuente,
} from '../shared/selection-hiring-rpt';

@Component({
  standalone: false,
  selector: 'app-sc-requisicion-personal',
  templateUrl: './sc-requisicion-personal.component.html',
  styleUrls: ['./sc-requisicion-personal.component.scss']
})
export class ScRequisicionPersonalComponent extends CBaseComponent implements OnInit, AfterViewInit, OnDestroy {
	@ViewChild('entrevistaForm', { static: false }) entrevistaForm?: DxFormComponent;
	@ViewChild('entrevistaDocumentoForm', { static: false }) entrevistaDocumentoForm?: DxFormComponent;
	@ViewChild('entrevistaDocumentoFileInput', { static: false })
	entrevistaDocumentoFileInput?: ElementRef<HTMLInputElement>;
	
	// Qué hace: Función de limpieza de listeners de arrastre horizontal (drag-to-scroll).
	private cleanupDragToScroll?: () => void;

	protected override etiquetaRegistro = 'la requisición de personal';
	protected override requiereEmpresaSesion = true;
	protected override mttoPageSize = 15;
	protected override mttoPageSizes = [15, 25, 50, 100];
	protected override mttoGridKeyExpr = 'CORR_REQUISICION_PERSONAL';
	protected override mttoParchearGridTrasGuardar = true;
	protected override mttoRemoteOperations = false;

	// Qué hace: estado y modelo para el modal de agregar observador a la requisición.
	// Cómo lo hace: controla la visibilidad del dx-popup y almacena el login seleccionado y los items del formulario.
	popupObservadorVisible = false;
	modelObservador: any = { LOGIN_SISTEMA: '' };
	itemsObservadorModal: any[] = [];

	// Qué hace: define las columnas visibles y anchos fijos de los desplegables de búsqueda (lookups).
	// Cómo lo hace: configura dataField, caption y width numérico para cada selector de la requisición.
	loginSistemaLookupColumns: any[] = [
		{ dataField: 'LOGIN_SISTEMA', caption: 'Login Sistema', width: 120 },
		{ dataField: 'NOMBRE_USUARIO', caption: 'Nombre Usuario', width: 250 },
	];

	tipoModalidadLookupColumns: any[] = [
		{ dataField: 'CORR_TIPO_MODALIDAD', caption: 'Modalidad', width: 120 },
		{ dataField: 'MODALIDAD_NOMBRE', caption: 'Tipo Modalidad', width: 280 },
	];

	tipoContratacionLookupColumns: any[] = [
		{ dataField: 'CORR_TIPO_CONTRATACION', caption: 'Contratacion', width: 120 },
		{ dataField: 'NOMBRE_TIPO_CONTRATACION', caption: 'Tipo Contratacion', width: 280 },
	];

	tipoVacanteLookupColumns: any[] = [
		{ dataField: 'CORR_TIPO_VACANTE', caption: 'Vacante', width: 120 },
		{ dataField: 'NOMBRE_TIPO_VACANTE', caption: 'Tipo Vacante', width: 280 },
	];

	unidadLookupColumns: any[] = [
		{ dataField: 'NOMBRE_UNIDAD_CATALOGO', caption: 'Unidad', width: 280 },
	];

	/** Filtro de unidad en el listado (0 = Todas). */
	filtroCorrUnidad: number = 0;
	private modelsListadoCompleto: ScRequisicionPersonal[] = [];
	barraFiltroUnidad: BarraMttoCombox | null = null;

	puestoLookupColumns: any[] = [
		{ dataField: 'CORR_PUESTO', caption: 'Puesto', width: 100 },
		{ dataField: 'CODIGO_PUESTO', caption: 'Código', width: 120 },
		{ dataField: 'NOMBRE_PUESTO', caption: 'Nombre Puesto', width: 250 },
	];

	descriptorPuestoLookupColumns: any[] = [
		{ dataField: 'CODIGO_DESCRIPTOR_PUESTO', caption: 'Código Descriptor', width: 140 },
		{ dataField: 'NOMBRE_PUESTO', caption: 'Nombre Puesto', width: 250 },
	];

	// Qué hace: columnas del lookup selector para empleado sustituto.
	// Cómo lo hace: define código, nombre y estado del empleado con anchos fijos (ocultando el correlativo interno).
	empleadoSustitutoLookupColumns: any[] = [
		{ dataField: 'CODIGO_EMPLEADO', caption: 'Código', width: 100 },
		{ dataField: 'NOMBRE_EMPLEADO', caption: 'Nombre Empleado', width: 250 },
		{ dataField: 'ESTADO_EMPLEADO', caption: 'Estado', width: 120 },
	];

	// Qué hace: banderas de control de modo sólo lectura y proceso de envío de requisición.
	// Cómo lo hace: variables booleanas que condicionan la habilitación de controles y botones.
	readOnly = false;
	enviandoRequisicion = false;

	// Qué hace: estado para el modal de visualización e impresión de reporte universal de la requisición.
	// Cómo lo hace: controla visibilidad del dx-popup, URL sanitizada del visor y estados de carga y timeout.
	imprimirPopupVisible = false;
	imprimirUrl: SafeResourceUrl | null = null;
	/** dx-load-panel dentro del popup hasta DocumentReady de DevExpress (postMessage). */
	imprimirLoading = false;
	private imprimirLoadFallbackTimer: ReturnType<typeof setTimeout> | null = null;

	// Qué hace: almacena los orígenes de datos para los selectores (lookups) de la requisición.
	// Cómo lo hace: arreglos que se pueblan en llenaComboBox() para desplegar opciones en el formulario.
	mCORR_TIPO_MODALIDAD: any[] = [];
	mCORR_TIPO_CONTRATACION: any[] = [];
	mCORR_TIPO_VACANTE: any[] = [];
	mLOGIN_SISTEMA: any[] = [];
	mCORR_UNIDAD: any[] = [];
	// Qué hace: Catálogo exclusivo para visualización en modo lectura/consulta.
	// Cómo lo hace: Se alimenta del endpoint GetCORR_UNIDAD_LECTURA_SC_REQUISICION_PERSONAL sin afectar las unidades del usuario en sesión.
	mCORR_UNIDAD_LECTURA: any[] = [];
	mCORR_PUESTO: any[] = [];
	mCORR_DESCRIPTOR_PUESTO: any[] = [];
	mCORR_EMPLEADO_SUSTITUTO: any[] = [];
	mCORR_TIPO_ENTREVISTA: any[] = [];

	/** Columnas del grid del tab (definidas en service.getTabDetalleColumns). */
	columnsTabDetalle: any[] = [];
	/** Summary del grid del tab. */
	summaryTabDetalle: any;

	/** Observadores — data del endpoint GetLOGIN_SISTEMA_SC_REQUISICION_PERSONAL. */
	modelsObservadores: any[] = [];
	columnsObservadores: any[] = [];
	summaryObservadores: any;

	/** Bitácora — data del endpoint GetCORR_BITACORA_SC_REQUISICION_PERSONAL. */
	modelsBitacora: any[] = [];
	columnsBitacora: any[] = [];
	summaryBitacora: any;

	/** Candidatos activos en proceso de selección asociados a la requisición. */
	modelsCandidatos: ScRequisicionPersonalCandidato[] = [];
	columnsCandidatos: any[] = [];
	summaryCandidatos: any;
	/** Fila enfocada en el grid Candidatos (para botón Entrevistas del toolbar). */
	candidatoFocusedKey: number | string | null = null;
	candidatoSeleccionado: ScRequisicionPersonalCandidato | null = null;
	puedeDecidirCandidatoEnSesion = false;

	/** Popup decisión jefatura (Aplica / No aplica). */
	popupDecisionVisible = false;
	guardandoDecision = false;
	decisionModel: {
		ESTADO_DECISION: string;
		OBSERVACION_DECISION: string;
		NOMBRE_PERSONA: string;
	} = { ESTADO_DECISION: '', OBSERVACION_DECISION: '', NOMBRE_PERSONA: '' };

	/** Workspace lateral derecho: expediente del candidato (solo consulta). */
	workspaceExpedienteVisible = false;
	workspaceExpedienteAbierto = false;
	private workspaceExpedienteCloseTimer: ReturnType<typeof setTimeout> | null = null;
	candidatoExpedienteSeleccionado: ScRequisicionPersonalCandidato | null = null;

	/** Datos persona (reutiliza app-sc-persona-datos-vista). */
	personaDatos: ScPersonaDatos | null = null;
	familiares: ScPersonaFamiliar[] = [];
	hijos: ScPersonaHijo[] = [];
	estudios: ScPersonaEstudio[] = [];
	idiomas: ScPersonaIdioma[] = [];
	competencias: ScPersonaCompetencia[] = [];
	experiencias: ScPersonaExperiencia[] = [];
	familiaresUees: ScPersonaFamiliarUees[] = [];
	fotoPersonaUrl: string | null = null;
	cargandoPersonaDatos = false;
	fotoPreviewVisible = false;

	/** Tab Documentos del expediente (solo consulta). */
	documentos: ScExpedienteDocumento[] = [];
	documentoColumns: any[] = [];
	documentosCargados = false;

	/** Workspace detalle entrevistas (slide-over desde abajo). */
	workspaceDetalleEntrevistasVisible = false;
	workspaceDetalleEntrevistasAbierto = false;
	private workspaceDetalleEntrevistasCloseTimer: ReturnType<typeof setTimeout> | null = null;
	candidatoEntrevistaSeleccionado: ScRequisicionPersonalCandidato | null = null;
	entrevistas: ScExpedienteEntrevista[] = [];
	entrevistaColumns: any[] = [];
	entrevistaItems: any[] = [];
	entrevistaModel: ScExpedienteEntrevista = this.fillEntrevistaData();
	entrevistaReadOnly = false;
	guardandoEntrevista = false;

	/** Popup confirmar reunión realizada. */
	marcarRealizadaPopupVisible = false;
	marcarRealizadaContext: ScExpedienteEntrevista | null = null;
	marcarRealizadaModel: {
		RESULTADO_ENTREVISTA: string;
		RESUMEN_ENTREVISTA: string;
	} = { RESULTADO_ENTREVISTA: '', RESUMEN_ENTREVISTA: '' };
	marcarRealizadaItems: any[] = [];
	guardandoMarcarRealizada = false;

	/** Adjuntos de entrevista (mismos endpoints que expediente-candidato). */
	entrevistaAdjuntosPopupVisible = false;
	entrevistaAdjuntosContext: ScExpedienteEntrevista | null = null;
	entrevistaDocumentos: ScExpedienteEntrevistaDocumento[] = [];
	entrevistaDocumentoColumns: any[] = [];
	entrevistaDocumentoItems: any[] = [];
	entrevistaDocumentoModel: ScExpedienteEntrevistaDocumento = this.fillEntrevistaDocumentoData();
	entrevistaDocumentoPopupVisible = false;
	guardandoEntrevistaDocumento = false;
	entrevistaDocumentoArchivo: File | null = null;
	entrevistaDocumentoArchivoDragOver = false;

	PDF!: SafeUrl;
	popupVisiblePdf = false;
	documentoPreviewEsImagen = false;
	private documentoPreviewObjectUrl: string | null = null;

	constructor(
		public override appInfoService: AppInfoService,
		public override router: ActivatedRoute,
		private navRouter: Router,
		private service: ScRequisicionPersonalService,
		private observadoresService: ScRequisicionObservadoresService,
		private solicitudService: ScSolicitudEmpleoService,
		private messageService: MessageService, //Import para usar PrimeNG Toast
		private authService: AuthService,
		private sanitizer: DomSanitizer,
		private elRef: ElementRef,
	) {
		super(appInfoService, router);
		this.columns = this.service.getColumns();
		this.summary = this.service.getSummary();
		this.items = this.service.getItems();


		this.columnsObservadores = this.service.getObservadoresColumns();
		this.summaryObservadores = this.service.getObservadoresSummary();
		this.itemsObservadorModal = this.observadoresService.getItemsObservadorModal();

		this.columnsBitacora = this.service.getBitacoraColumns();
		this.summaryBitacora = this.service.getBitacoraSummary();

		this.columnsCandidatos = this.service.getCandidatosColumns();
		this.summaryCandidatos = this.service.getCandidatosSummary();
		this.entrevistaColumns = this.service.getEntrevistaColumns();
		this.entrevistaItems = this.service.getEntrevistaItems([]);
		this.entrevistaDocumentoColumns = this.service.getEntrevistaDocumentoColumns();
		this.entrevistaDocumentoItems = this.service.getEntrevistaDocumentoItems();
		this.marcarRealizadaItems = this.service.getMarcarRealizadaEntrevistaItems();
		this.documentoColumns = this.service.getExpedienteDocumentoColumns();
	}

	/**
	 * Texto del botón "Enviar requisición".
	 * Visible con requisición guardada en Borrador o Devuelta (edición o consulta).
	 */
	get btnEnviarRequisicion(): string {
		return this.motivoNoPuedeEnviarRequisicion() === null ? 'Enviar requisición' : '';
	}

	/**
	 * Botón Imprimir — mismo criterio que Activar proceso en expediente:
	 * visible al tener requisición seleccionada/abierta (CORR > 0).
	 */
	get btnImprimirRequisicion(): string {
		const corr = Number(this.model?.CORR_REQUISICION_PERSONAL) || 0;
		return corr > 0 ? 'Imprimir' : '';
	}

	/**
	 * Abre el visor universal SelectionHiring.aspx (XtraReports).
	 * fuente = ruta del componente (sc-requisicion-personal); report = catálogo SPA/RPT.
	 * Para agregar otro reporte: case en SelectionHiring.aspx.cs + buildSelectionHiringRptUrl.
	 */
	imprimirRequisicion(): void {
		const corr = Number(this.model?.CORR_REQUISICION_PERSONAL) || 0;
		const corrEmpresa =
			Number(this.model?.CORR_EMPRESA) ||
			Number(this.authService?.decodedToken?.CORR_EMPRESA) ||
			0;
		if (corr <= 0 || corrEmpresa <= 0) {
			this.notifyFx('Guarde o seleccione una requisición para imprimir.', NotifyType.Warning);
			return;
		}

		const fuente = resolveSelectionHiringFuente(this.router, this.urlOpcion);
		if (!fuente) {
			this.notifyFx('No se pudo resolver la fuente del reporte (ruta SPA).', NotifyType.Error);
			return;
		}

		this.clearImprimirLoadFallback();
		this.imprimirUrl = null;
		this.imprimirLoading = true;
		this.imprimirPopupVisible = true;

		this.service
			.getRptToken()
			.pipe(take(1))
			.subscribe({
				next: (res: any) => {
					const token = res?.Token || res?.Data?.Token || res?.token;
					if (!token) {
						this.imprimirLoading = false;
						this.imprimirPopupVisible = false;
						this.notifyFx('No se pudo obtener el token de reportería.', NotifyType.Error);
						return;
					}
					// Visor universal: ?fuente=&report=&CORR_...=&token=
					// Si en el futuro esta fuente tuviera varios reportes, agregar formato: 'corto'|'extenso'
					const url = buildSelectionHiringRptUrl({
						fuente,
						report: SELECTION_HIRING_RPT.REQUISICION_PERSONAL,
						params: {
							CORR_EMPRESA: corrEmpresa,
							CORR_REQUISICION_PERSONAL: corr,
						},
						token,
					});
					this.imprimirUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
					// Respaldo si DocumentReady no llega (p. ej. error de red).
					this.imprimirLoadFallbackTimer = setTimeout(() => {
						this.imprimirLoading = false;
						this.imprimirLoadFallbackTimer = null;
					}, 45000);
				},
				error: (err: any) => {
					this.imprimirLoading = false;
					this.imprimirPopupVisible = false;
					this.notifyFx(err?.ErrorMessage || err?.message || err || 'Error al preparar impresión', NotifyType.Error);
				},
			});
	}

	// Qué hace: escucha mensajes del visor de reportes para remover el indicador de carga.
	// Cómo lo hace: valida tipo y origen del evento window:message y desactiva el estado de carga.
	// eslint-disable-next-line @typescript-eslint/member-ordering
	@HostListener('window:message', ['$event'])
	onImprimirRptMessage(event: MessageEvent): void {
		const data = event?.data;
		if (!data || data.type !== 'sguees-rpt-ready' || data.source !== SELECTION_HIRING_RPT_MESSAGE_SOURCE) {
			return;
		}
		this.clearImprimirLoadFallback();
		this.imprimirLoading = false;
	}

	/** Fallback: si el shell del iframe cargó pero no hay viewer, no dejar el panel colgado. */
	onImprimirIframeLoad(): void {
		// El aviso real llega por postMessage (DocumentReady). Aquí solo un respaldo corto
		// por si la página de error no pudo ejecutar script.
		if (!this.imprimirLoading) {
			return;
		}
		this.clearImprimirLoadFallback();
		this.imprimirLoadFallbackTimer = setTimeout(() => {
			this.imprimirLoading = false;
			this.imprimirLoadFallbackTimer = null;
		}, 8000);
	}

	cerrarImprimirPopup(): void {
		this.clearImprimirLoadFallback();
		this.imprimirPopupVisible = false;
		this.imprimirUrl = null;
		this.imprimirLoading = false;
	}

	private clearImprimirLoadFallback(): void {
		if (this.imprimirLoadFallbackTimer != null) {
			clearTimeout(this.imprimirLoadFallbackTimer);
			this.imprimirLoadFallbackTimer = null;
		}
	}

	get editandoEntrevista(): boolean {
		return (this.entrevistaModel?.CORR_EXPEDIENTE_ENTREVISTA ?? 0) > 0;
	}

	get editandoEntrevistaDocumento(): boolean {
		return (this.entrevistaDocumentoModel?.CORR_ENTREVISTA_DOCUMENTO ?? 0) > 0;
	}

	/** Alta/edición/borrado de adjuntos: misma regla que gestionar la entrevista. */
	get puedeGestionarAdjuntosEntrevista(): boolean {
		return this.puedeGestionarEntrevista(this.entrevistaAdjuntosContext);
	}

	get entrevistaDocumentoArchivoVisible(): boolean {
		return (
			!!this.entrevistaDocumentoArchivo ||
			(this.editandoEntrevistaDocumento && !!this.entrevistaDocumentoModel?.NOMBRE_ARCHIVO)
		);
	}

	get entrevistaDocumentoArchivoEsNuevo(): boolean {
		return !!this.entrevistaDocumentoArchivo;
	}

	get entrevistaDocumentoArchivoEtiqueta(): string {
		if (this.entrevistaDocumentoArchivo) {
			return `${this.truncarNombreArchivo(this.entrevistaDocumentoArchivo.name)} (${this.formatFileSize(this.entrevistaDocumentoArchivo.size)})`;
		}
		if (this.editandoEntrevistaDocumento && this.entrevistaDocumentoModel?.NOMBRE_ARCHIVO) {
			return this.truncarNombreArchivo(this.entrevistaDocumentoModel.NOMBRE_ARCHIVO);
		}
		return '';
	}

	get entrevistaDocumentoArchivoResumen(): string {
		if (this.entrevistaDocumentoArchivo) {
			return `1 archivo (${this.formatFileSize(this.entrevistaDocumentoArchivo.size)} en total)`;
		}
		if (
			this.editandoEntrevistaDocumento &&
			this.entrevistaDocumentoModel?.NOMBRE_ARCHIVO &&
			!this.entrevistaDocumentoArchivo
		) {
			return 'Archivo actual (sin cambios)';
		}
		return '';
	}

	get entrevistaAdjuntosTitulo(): string {
		const corr = this.entrevistaAdjuntosContext?.CORR_EXPEDIENTE_ENTREVISTA ?? 0;
		return corr > 0 ? `Adjuntos — Entrevista #${corr}` : 'Adjuntos de entrevista';
	}

	ngOnInit(): void {
		this.inicializaOpciones();
		this.llenaComboBox();
		this.getCORR_TIPO_ENTREVISTA();
		this.consultar();
		this.subTituloVentana = 'Proceso y control de requisiciones de personal';
	}

	// Qué hace: Inicializa listeners del DOM una vez renderizada la vista.
	// Cómo lo hace: Invoca el método initDragToScroll para habilitar arrastre horizontal en la grilla.
	ngAfterViewInit(): void {
		this.initDragToScroll();
	}

	// Qué hace: Limpia los event listeners al destruir el componente.
	// Cómo lo hace: Ejecuta la función cleanupDragToScroll para evitar fugas de memoria.
	ngOnDestroy(): void {
		if (this.cleanupDragToScroll) {
			this.cleanupDragToScroll();
		}
	}

	// Qué hace: Permite hacer scroll horizontal en la grilla mediante clic y arrastre desde cualquier fila.
	// Cómo lo hace: Captura mousedown, mousemove y mouseup en .dx-datagrid-rowsview y actualiza scrollLeft según el desplazamiento del ratón.
	private initDragToScroll(): void {
		const host = this.elRef.nativeElement;
		let isDown = false;
		let startX = 0;
		let scrollLeft = 0;
		let hasDragged = false;
		let scrollContainer: HTMLElement | null = null;

		// Qué hace: Inicia el arrastre horizontal sobre registros sin interferir con la barra de scroll inferior.
		// Cómo lo hace: Ignora clics en la barra de scroll y controles interactivos, asegurando que el clic provenga de filas de la grilla.
		const onMouseDown = (e: MouseEvent) => {
			if (e.button !== 0) return; // Solo botón izquierdo
			const target = e.target as HTMLElement;

			// Ignorar clics sobre la barra de desplazamiento inferior y sus deslizadores
			if (target.closest('.dx-scrollable-scrollbar, .dx-scrollable-scroll, .dx-scrollbar-horizontal, .dx-scrollbar-vertical')) {
				return;
			}

			// No activar arrastre sobre botones, inputs, links o iconos de acción
			if (target.closest('button, .dx-button, a, input, select, textarea, .dx-checkbox, .dx-link, [role="button"]')) {
				return;
			}

			// Verificar que el clic provenga de las filas/contenido de la tabla
			const rowsView = target.closest('.dx-datagrid-rowsview');
			const isTableContent = !!target.closest('.dx-data-row, .dx-datagrid-content');
			if (!rowsView || !isTableContent) return;

			scrollContainer = host.querySelector('.sguees-data-grid-mtto .dx-datagrid-rowsview .dx-scrollable-container');
			if (!scrollContainer) return;

			isDown = true;
			hasDragged = false;
			startX = e.pageX;
			scrollLeft = scrollContainer.scrollLeft;
		};

		const onMouseMove = (e: MouseEvent) => {
			if (!isDown || !scrollContainer) return;
			const walk = e.pageX - startX;
			if (Math.abs(walk) > 4) {
				hasDragged = true;
				scrollContainer.scrollLeft = scrollLeft - walk;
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

	//#region <Tabs dx-tab-panel — carga de datos>

	/**
	 * Carga la data de cada tab al entrar en edición.
	 * Invocar desde editarClick (override) o rowDblClick cuando banderaMtto = Update.
	 */
	cargarDatosTabs(): void {
		this.cargarObservadores();
		this.cargarBitacora();
		this.cargarCandidatos();
	}

	/** Vacía los arrays de los tabs (útil al presionar Nuevo). */
	limpiarDatosTabs(): void {
		this.modelsObservadores = [];
		this.modelsBitacora = [];
		this.modelsCandidatos = [];
		this.candidatoFocusedKey = null;
		this.candidatoSeleccionado = null;
		this.cerrarWorkspaceExpediente(false);
		this.cerrarWorkspaceEntrevistas(false);
	}

	// Qué hace: Carga los observadores ligados a la requisición actual.
	// Cómo lo hace: Valida que la requisición exista en BD antes de consultar el endpoint por CORR_REQUISICION_PERSONAL.
	cargarObservadores(): void {
		if (!this.model?.CORR_REQUISICION_PERSONAL || this.model.CORR_REQUISICION_PERSONAL <= 0) {
			this.modelsObservadores = [];
			return;
		}

		this.observadoresService
			.getForRequisicionPersonal(this.fillParam(this.model?.CORR_REQUISICION_PERSONAL))
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.modelsObservadores = response.Data ?? [];
					} else {
						this.modelsObservadores = [];
						this.notifyFx(response.ErrorMessage, NotifyType.Error);
					}
				},
				error: (error: any) => {
					this.modelsObservadores = [];
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	/** Carga bitácora desde SC_REQUISICION_PERSONAL/GetCORR_BITACORA_SC_REQUISICION_PERSONAL. */
	cargarBitacora(): void {
		if (!this.model?.CORR_REQUISICION_PERSONAL || this.model.CORR_REQUISICION_PERSONAL <= 0) {
			this.modelsBitacora = [];
			return;
		}

		this.service
			.getBitacora(this.fillParam(this.model.CORR_REQUISICION_PERSONAL))
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.modelsBitacora = response.Data ?? [];
					} else {
						this.modelsBitacora = [];
						this.notifyFx(response.ErrorMessage, NotifyType.Error);
					}
				},
				error: (error: any) => {
					this.modelsBitacora = [];
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	/** Carga los candidatos activos cuyo expediente ya está en proceso de selección. */
	cargarCandidatos(): void {
		if (!this.model?.CORR_REQUISICION_PERSONAL || this.model.CORR_REQUISICION_PERSONAL <= 0) {
			this.modelsCandidatos = [];
			this.candidatoFocusedKey = null;
			this.candidatoSeleccionado = null;
			return;
		}

		this.service
			.getCandidatos(this.fillParam(this.model.CORR_REQUISICION_PERSONAL))
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.modelsCandidatos = response.Data ?? [];
					} else {
						this.modelsCandidatos = [];
						this.notifyFx(response.ErrorMessage, NotifyType.Error);
					}
					this.candidatoFocusedKey = null;
					this.candidatoSeleccionado = null;
					this.actualizarPermisoDecidirCandidato();
				},
				error: (error: any) => {
					this.modelsCandidatos = [];
					this.candidatoFocusedKey = null;
					this.candidatoSeleccionado = null;
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	/** Guarda el candidato de la fila enfocada en el grid. */
	onCandidatoFocusedRowChanged(e: any): void {
		const row = e?.row?.data as ScRequisicionPersonalCandidato | undefined;
		this.candidatoFocusedKey = e?.row?.key ?? null;
		this.candidatoSeleccionado = row ?? null;
	}

	private actualizarPermisoDecidirCandidato(): void {
		const corrRequisicion = Number(this.model?.CORR_REQUISICION_PERSONAL ?? 0);
		this.puedeDecidirCandidatoEnSesion = false;
		if (corrRequisicion <= 0) {
			return;
		}

		this.service
			.puedeDecidirCandidato(corrRequisicion)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.puedeDecidirCandidatoEnSesion =
						response?.Result === true && response?.Data === true;
				},
				error: () => {
					this.puedeDecidirCandidatoEnSesion = false;
				},
			});
	}

	/** Toolbar Entrevistas: requiere fila seleccionada antes de abrir el workspace. */
	abrirEntrevistasCandidatoSeleccionado(): void {
		if (!this.candidatoSeleccionado) {
			this.notifyFx('Seleccione un candidato en el listado.', NotifyType.Warning);
			return;
		}
		this.abrirWorkspaceEntrevistas(this.candidatoSeleccionado);
	}

	/** Toolbar Expediente: consulta del candidato seleccionado (workspace derecho). */
	abrirExpedienteCandidatoSeleccionado(): void {
		if (!this.candidatoSeleccionado) {
			this.notifyFx('Seleccione un candidato en el listado.', NotifyType.Warning);
			return;
		}
		this.abrirWorkspaceExpediente(this.candidatoSeleccionado);
	}

	get esSolicitanteRequisicion(): boolean {
		const creador = `${this.model?.USUARIO_CREA ?? ''}`.trim().toLowerCase();
		return !!creador && creador === this.getLoginSesion().toLowerCase();
	}

	get puedeDecidirCandidato(): boolean {
		if (!this.puedeDecidirCandidatoEnSesion || !this.permiteEdit) {
			return false;
		}
		const estado = `${this.candidatoSeleccionado?.ESTADO_DECISION ?? 'PENDIENTE'}`.trim().toUpperCase();
		return !!this.candidatoSeleccionado && (estado === '' || estado === 'PENDIENTE');
	}

	// Qué hace: Retorna el número de plazas cubiertas de la requisición activa.
	// Cómo lo hace: Cuenta candidatos con decisión APLICA o estado 5 (Contratado) en modelsCandidatos o toma PLAZAS_CUBIERTAS del modelo.
	get plazasCubiertasRequisicion(): number {
		if (this.modelsCandidatos && this.modelsCandidatos.length > 0) {
			return this.modelsCandidatos.filter(
				(c: any) => `${c?.ESTADO_DECISION ?? ''}`.toUpperCase() === 'APLICA' || Number(c?.CORR_ESTADO_EXPEDIENTE) === 5
			).length;
		}
		return Number(this.model?.PLAZAS_CUBIERTAS ?? 0);
	}

	// Qué hace: Indica si todas las plazas de la requisición han sido cubiertas.
	// Cómo lo hace: Compara si plazasCubiertasRequisicion es mayor o igual que CANTIDAD_PLAZAS y esta última es mayor a 0.
	get vacantesCompletas(): boolean {
		const total = Number(this.model?.CANTIDAD_PLAZAS ?? 0);
		return total > 0 && this.plazasCubiertasRequisicion >= total;
	}

	abrirDecisionCandidato(estado: 'APLICA' | 'NO_APLICA'): void {
		if (!this.candidatoSeleccionado) {
			this.notifyFx('Seleccione un candidato en el listado.', NotifyType.Warning);
			return;
		}
		// Qué hace: Impide generar movimiento de personal si todas las plazas ya fueron cubiertas.
		// Cómo lo hace: Si la acción es 'APLICA' y vacantesCompletas es true, muestra alerta preventiva y detiene el flujo.
		if (estado === 'APLICA' && this.vacantesCompletas) {
			this.notifyFx(
				`Todas las plazas de esta requisición ya han sido cubiertas (${this.plazasCubiertasRequisicion} de ${this.model.CANTIDAD_PLAZAS}).`,
				NotifyType.Warning
			);
			return;
		}
		if (!this.esSolicitanteRequisicion && !this.puedeDecidirCandidatoEnSesion) {
			this.notifyFx('Solo el solicitante o el jefe de unidad de la requisición puede decidir Aplica / No aplica.', NotifyType.Warning);
			return;
		}
		const actual = `${this.candidatoSeleccionado.ESTADO_DECISION ?? 'PENDIENTE'}`.trim().toUpperCase();
		if (actual === 'APLICA' || actual === 'NO_APLICA') {
			this.notifyFx('Este candidato ya tiene una decisión registrada.', NotifyType.Warning);
			return;
		}

		this.decisionModel = {
			ESTADO_DECISION: estado,
			OBSERVACION_DECISION: '',
			NOMBRE_PERSONA: this.candidatoSeleccionado.NOMBRE_PERSONA || '',
		};
		this.popupDecisionVisible = true;
	}

	cerrarPopupDecision(): void {
		if (this.guardandoDecision) {
			return;
		}
		this.popupDecisionVisible = false;
	}

	confirmarDecisionCandidato(): void {
		const cand = this.candidatoSeleccionado;
		const corrReq = this.model?.CORR_REQUISICION_PERSONAL ?? 0;
		if (!cand || corrReq <= 0) {
			return;
		}

		this.guardandoDecision = true;
		this.service
			.decidirCandidato({
				CORR_REQUISICION_PERSONAL: corrReq,
				CORR_SOLICITUD_EMPLEO: cand.CORR_SOLICITUD_EMPLEO,
				CORR_EXPEDIENTE_CANDIDATO: cand.CORR_EXPEDIENTE_CANDIDATO,
				ESTADO_DECISION: this.decisionModel.ESTADO_DECISION,
				OBSERVACION_DECISION: this.decisionModel.OBSERVACION_DECISION?.trim() || undefined,
			})
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.guardandoDecision = false;
					if (!response?.Result) {
						this.notifyFx(
							response?.ErrorMessage || 'No se pudo registrar la decisión.',
							NotifyType.Error
						);
						return;
					}
					this.popupDecisionVisible = false;
					this.notifyFx(
						this.decisionModel.ESTADO_DECISION === 'APLICA'
							? 'Se generó el movimiento de personal.'
							: 'Candidato rechazado.',
						NotifyType.Success
					);
					this.cargarCandidatos();
				},
				error: (err: any) => {
					this.guardandoDecision = false;
					this.notifyFx(
						err?.error?.ErrorMessage || err?.message || 'Error al registrar la decisión.',
						NotifyType.Error
					);
				},
			});
	}

	getEstadoDecisionLabel(estado?: string): string {
		return this.service.getEstadoDecisionLabel(estado);
	}

	abrirWorkspaceExpediente(candidato: ScRequisicionPersonalCandidato): void {
		if (!candidato?.CORR_PERSONA_DATOS) {
			this.notifyFx(
				'El candidato no tiene datos de persona válidos para consultar el expediente.',
				NotifyType.Warning
			);
			return;
		}

		this.candidatoExpedienteSeleccionado = candidato;
		this.documentosCargados = false;
		this.documentos = [];
		this.consultarPersonaDatos(candidato.CORR_PERSONA_DATOS);
		this.consultarDocumentosExpediente(candidato.CORR_EXPEDIENTE_CANDIDATO);
		this.workspaceExpedienteVisible = true;
		setTimeout(() => {
			this.workspaceExpedienteAbierto = true;
		}, 20);
	}

	cerrarWorkspaceExpediente(animar = true): void {
		if (this.workspaceExpedienteCloseTimer) {
			clearTimeout(this.workspaceExpedienteCloseTimer);
			this.workspaceExpedienteCloseTimer = null;
		}

		if (!animar || !this.workspaceExpedienteVisible) {
			this.workspaceExpedienteAbierto = false;
			this.workspaceExpedienteVisible = false;
			this.candidatoExpedienteSeleccionado = null;
			this.limpiarPersonaDatos();
			return;
		}

		this.workspaceExpedienteAbierto = false;
		this.workspaceExpedienteCloseTimer = setTimeout(() => {
			this.workspaceExpedienteVisible = false;
			this.candidatoExpedienteSeleccionado = null;
			this.limpiarPersonaDatos();
			this.workspaceExpedienteCloseTimer = null;
		}, 280);
	}

	consultarPersonaDatos(corrPersonaDatos: number): void {
		if (corrPersonaDatos <= 0) {
			this.limpiarPersonaDatos();
			return;
		}

		this.cargandoPersonaDatos = true;
		const coleccion = (controller: string) =>
			this.solicitudService.getPersonaColeccion(controller, corrPersonaDatos).pipe(catchError(() => this.emptyResult()));

		forkJoin({
			persona: this.solicitudService.getPersonaDatos(corrPersonaDatos),
			familiares: coleccion('SC_PERSONA_FAMILIAR'),
			hijos: coleccion('SC_PERSONA_HIJOS'),
			estudios: coleccion('SC_PERSONA_ESTUDIO'),
			idiomas: coleccion('SC_PERSONA_IDIOMAS'),
			competencias: coleccion('SC_PERSONA_COMPETENCIAS_TECNICAS'),
			experiencias: coleccion('SC_PERSONA_EXPERIENCIA_LABORAL'),
			familiaresUees: coleccion('SC_PERSONA_FAMILIAR_UEES'),
		})
			.pipe(take(1))
			.subscribe({
				next: (response) => {
					if (response.persona?.Result && response.persona?.Data) {
						this.personaDatos = response.persona.Data;
						this.cargarFotoPersona(corrPersonaDatos, this.personaDatos?.FOTO_URL);
					} else {
						this.personaDatos = null;
						this.revocarFotoPersona();
					}
					this.familiares = this.asArray(response.familiares?.Data);
					this.hijos = this.asArray(response.hijos?.Data);
					this.estudios = this.asArray(response.estudios?.Data);
					this.idiomas = this.asArray(response.idiomas?.Data);
					this.competencias = this.asArray(response.competencias?.Data);
					this.experiencias = this.asArray(response.experiencias?.Data);
					this.familiaresUees = this.asArray(response.familiaresUees?.Data);
					this.cargandoPersonaDatos = false;
				},
				error: (error: any) => {
					this.limpiarPersonaDatos();
					this.notifyFx(error?.message || error || 'Error al cargar el expediente.', NotifyType.Error);
				},
			});
	}

	abrirFotoPreview(): void {
		if (!this.fotoPersonaUrl) {
			return;
		}
		this.fotoPreviewVisible = true;
	}

	cerrarFotoPreview(): void {
		this.fotoPreviewVisible = false;
	}

	// Qué hace: escucha la pulsación de la tecla Escape para cerrar la vista previa de foto si está activa.
	// Cómo lo hace: evalúa si fotoPreviewVisible es true y ejecuta cerrarFotoPreview().
	// eslint-disable-next-line @typescript-eslint/member-ordering
	@HostListener('document:keydown.escape')
	onEscape(): void {
		if (this.fotoPreviewVisible) {
			this.cerrarFotoPreview();
		}
	}

	private limpiarPersonaDatos(): void {
		this.revocarFotoPersona();
		this.personaDatos = null;
		this.familiares = [];
		this.hijos = [];
		this.estudios = [];
		this.idiomas = [];
		this.competencias = [];
		this.experiencias = [];
		this.familiaresUees = [];
		this.cargandoPersonaDatos = false;
		this.documentos = [];
		this.documentosCargados = false;
	}

	onDocumentosTabSelected(): void {
		const corr = this.candidatoExpedienteSeleccionado?.CORR_EXPEDIENTE_CANDIDATO ?? 0;
		if (!this.documentosCargados && corr > 0) {
			this.consultarDocumentosExpediente(corr);
		}
	}

	consultarDocumentosExpediente(corrExpediente: number): void {
		if (corrExpediente <= 0) {
			this.documentos = [];
			this.documentosCargados = false;
			return;
		}

		this.service
			.getAllExpedienteDocumento(corrExpediente)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.documentos = response?.Result ? response.Data ?? [] : [];
					this.documentosCargados = true;
				},
				error: () => {
					this.documentos = [];
					this.documentosCargados = false;
				},
			});
	}

	onVerDocumentoExpedienteClick(row: ScExpedienteDocumento, e?: { event?: Event }): void {
		e?.event?.stopPropagation?.();
		this.verDocumentoExpediente(row);
	}

	verDocumentoExpediente(row: ScExpedienteDocumento): void {
		const corrExpediente =
			Number(row?.CORR_EXPEDIENTE_CANDIDATO ?? 0) ||
			Number(this.candidatoExpedienteSeleccionado?.CORR_EXPEDIENTE_CANDIDATO ?? 0);
		const corrDocumento = Number(row?.CORR_EXPEDIENTE_DOCUMENTO ?? 0);
		const nombreArchivo = row?.NOMBRE_ARCHIVO ?? '';

		if (corrExpediente <= 0 || corrDocumento <= 0 || !nombreArchivo) {
			return;
		}

		this.service
			.getExpedienteDocumentoBlob({
				CORR_EXPEDIENTE_CANDIDATO: corrExpediente,
				CORR_EXPEDIENTE_DOCUMENTO: corrDocumento,
				NOMBRE_ARCHIVO: nombreArchivo,
			})
			.pipe(take(1))
			.subscribe({
				next: (blob) => {
					if (!blob || blob.size <= 0) {
						this.notifyFx('Error al generar el documento.', NotifyType.Error);
						return;
					}

					const ext = (nombreArchivo.split('.').pop() || '').toLowerCase();
					const objectUrl = window.URL.createObjectURL(blob);

					if (ext === 'pdf' || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) {
						this.revokeDocumentoPreview();
						this.documentoPreviewObjectUrl = objectUrl;
						this.documentoPreviewEsImagen = ext !== 'pdf';
						this.PDF = this.sanitizer.bypassSecurityTrustResourceUrl(objectUrl);
						this.popupVisiblePdf = true;
						return;
					}

					window.open(objectUrl, '_blank');
					setTimeout(() => window.URL.revokeObjectURL(objectUrl), 60000);
				},
				error: (err: any) => {
					this.notifyFx(
						err?.error?.ErrorMessage || err?.message || 'Error al visualizar el documento.',
						NotifyType.Error
					);
				},
			});
	}

	private revocarFotoPersona(): void {
		this.cerrarFotoPreview();
		if (this.fotoPersonaUrl) {
			URL.revokeObjectURL(this.fotoPersonaUrl);
			this.fotoPersonaUrl = null;
		}
	}

	private cargarFotoPersona(corrPersonaDatos: number, fotoUrl?: string): void {
		this.revocarFotoPersona();
		if (corrPersonaDatos <= 0 || !`${fotoUrl ?? ''}`.trim()) {
			return;
		}

		this.solicitudService
			.getPersonaFoto(corrPersonaDatos)
			.pipe(take(1))
			.subscribe({
				next: (blob) => {
					if (blob && blob.size > 0 && (blob.type || '').startsWith('image/')) {
						this.fotoPersonaUrl = URL.createObjectURL(blob);
					}
				},
				error: () => {
					this.fotoPersonaUrl = null;
				},
			});
	}

	private asArray<T>(data: any): T[] {
		return Array.isArray(data) ? data : [];
	}

	private emptyResult() {
		return of({ Result: true, Data: [] } as any);
	}

	// Qué hace: Abre el modal para agregar observadores inicializando el estado limpio.
	// Cómo lo hace: Valida que la requisición exista en BD, resetea el modelo y activa la visibilidad del popup.
	abrirModalObservador(): void {
		if (!this.model?.CORR_REQUISICION_PERSONAL || this.model.CORR_REQUISICION_PERSONAL <= 0) {
			this.notifyFx('Debe guardar la requisición antes de agregar observadores.', NotifyType.Warning);
			return;
		}
		this.modelObservador = { LOGIN_SISTEMA: '' };
		if (!this.mLOGIN_SISTEMA?.length) {
			this.getLOGIN_SISTEMA();
		}
		this.popupObservadorVisible = true;
	}

	// Qué hace: Cierra el modal de observador y limpia el modelo en memoria.
	// Cómo lo hace: Pone popupObservadorVisible en false y resetea LOGIN_SISTEMA.
	cerrarModalObservador(): void {
		this.popupObservadorVisible = false;
		this.modelObservador = { LOGIN_SISTEMA: '' };
	}

	/** Alta de observador ligado a la requisición actual (mismo CreateAsync del API). */
	guardarObservadorRequisicion(): void {
		if (!this.modelObservador?.LOGIN_SISTEMA) {
			this.notifyFx('Debe seleccionar un usuario.', NotifyType.Warning);
			return;
		}
		if (!this.model?.CORR_REQUISICION_PERSONAL || this.model.CORR_REQUISICION_PERSONAL <= 0) {
			this.notifyFx('Debe guardar la requisición antes de agregar observadores.', NotifyType.Warning);
			return;
		}

		const payload = {
			CORR_REQUISICION_OBSERVADORES: 0,
			CORR_REQUISICION_PERSONAL: this.model.CORR_REQUISICION_PERSONAL,
			LOGIN_SISTEMA: this.modelObservador.LOGIN_SISTEMA,
			TIPO_OBSERVADOR: '',
			FECHA_ASIGNACION: new Date(),
			ACTIVO: true,
		};

		this.loadingVisible = true;
		this.observadoresService
			.guardarObservadorRequisicion(payload)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						//this.notifyFx('Observador agregado con éxito!', NotifyType.Success);
						this.messageService.add({
						severity: 'success',
						summary: 'Éxito',
						detail: 'Observador agregado con éxito a su requisición'
					});
						this.cerrarModalObservador();
						this.cargarObservadores();
					} else {
						//this.notifyFx(response.ErrorMessage, NotifyType.Error);
						this.messageService.add({
							severity: 'warn',
							summary: 'Validacion',
							detail: response.ErrorMessage
						});
					}
					this.loadingVisible = false;
				},
				error: (error: any) => {
					//this.notifyFx(error, NotifyType.Error);
					this.messageService.add({
						severity: 'error',
						summary: 'Error',
						detail: error
					});
					this.loadingVisible = false;
				},
			});
	}

	/** Al crear registro nuevo, limpiar tabs (cuando se conecte API). */
	override nuevo(): void {
		super.nuevo();
		this.readOnly = false;
			this.mCORR_UNIDAD_LECTURA = [];
		this.limpiarDatosTabs();
		this.cerrarModalObservador();
		this.mCORR_PUESTO = [];
		this.mCORR_DESCRIPTOR_PUESTO = []; // Sin unidad aún → sin listado de descriptores
		// Ocultar campos condicionales al iniciar un registro nuevo
		this.model.ES_PERMANENTE = true;
		this.model.REQUIERE_SUSTITUCION = false;
		setTimeout(() => {
			this.aplicarVisibilidadTiempoContrato(true); // ES_PERMANENTE=true → ocultar TIEMPO_CONTRATO
			this.aplicarVisibilidadEmpleadoSustituto(false); // REQUIERE_SUSTITUCION=false → ocultar sustituto
		}, 0);
	}

	/**
	 * Editar solo si estado es Borrador/Devuelta.
	 * Si no es editable → abre en consulta (sin Guardar), igual que doble clic.
	 */
	override editarClick(e: any): void {
		const rowData = e?.row?.data ?? e?.data;
		if (rowData && !this.service.esEstadoRequisicionEditable(rowData.CORR_ESTADO_REQUISICION)) {
			this.abrirEnConsulta(rowData);
			return;
		}

		super.editarClick(e);
			this.mCORR_UNIDAD_LECTURA = [];
		this.readOnly = false;
		this.cargarDatosTabs();
		setTimeout(() => {
			this.precargarCascadaUnidadPuestoDescriptor();
			this.sincronizarVisibilidadTiempoContrato();
			this.sincronizarVisibilidadEmpleadoSustituto();
		}, 0);
	}

	/** Al consultar (doble clic): formulario sin Guardar (isForm=false). */
	// Qué hace: Al seleccionar o enfocar un registro en la grilla del catálogo, pre-carga la unidad organizativa.
	// Cómo lo hace: Si la fila tiene CORR_UNIDAD y NOMBRE_UNIDAD, pre-puebla mCORR_UNIDAD_LECTURA síncronamente y llama al endpoint en segundo plano para que al entrar ya esté listo sin parpadeos.
	override focusedRowChanged(e: any): void {
		super.focusedRowChanged(e);
		const row = e?.row?.data;
		if (row?.CORR_UNIDAD) {
			if (row.NOMBRE_UNIDAD) {
				this.mCORR_UNIDAD_LECTURA = [
					{
						CORR_UNIDAD: Number(row.CORR_UNIDAD),
						NOMBRE_UNIDAD: row.NOMBRE_UNIDAD,
					},
				];
			}
			this.getCORR_UNIDAD_LECTURA(row.CORR_UNIDAD);
		}
	}

	override rowDblClick(e: any): void {
		const rowData = e?.data ?? e?.row?.data;
		this.abrirEnConsulta(rowData);
	}

	/** Abre el registro en modo consulta (Not_Defined): sin botón Guardar, campos bloqueados. */
	private abrirEnConsulta(rowData?: any): void {
		if (rowData) {
			this.modelUpdate = { ...rowData };
			this.model = this.fillData(rowData);
			// Qué hace: Siembra síncronamente la unidad para que aparezca pintada al instante en que abre el formulario.
			// Cómo lo hace: Construye el objeto con CORR_UNIDAD y NOMBRE_UNIDAD y lo asigna directamente a mCORR_UNIDAD_LECTURA.
			if (rowData.CORR_UNIDAD && rowData.NOMBRE_UNIDAD) {
				this.mCORR_UNIDAD_LECTURA = [
					{
						CORR_UNIDAD: Number(rowData.CORR_UNIDAD),
						NOMBRE_UNIDAD: rowData.NOMBRE_UNIDAD,
					},
				];
			}
		}
		this.AsignaStatus(UpdateType.Not_Defined);
		this.getCORR_UNIDAD_LECTURA(rowData?.CORR_UNIDAD);
		this.readOnly = true;
		this.cargarDatosTabs();
		setTimeout(() => {
			if (this.dataForm?.instance) {
				this.dataForm.instance.option('formData', this.model);
			}
			this.bloquear();
			this.precargarCascadaUnidadPuestoDescriptor();
			this.sincronizarVisibilidadTiempoContrato();
			this.sincronizarVisibilidadEmpleadoSustituto();
		}, 0);
	}

	// Qué hace: Controla la visibilidad del ícono Editar en la grilla principal.
	// Cómo lo hace: Solo permite editar si el usuario tiene permiso U y la requisición está en Borrador (1) o Devuelta (3).
	override getPermiteEditar(e: any): boolean {
		const data = e?.row?.data ?? e?.data;
		return this.permiteEdit && this.service.esEstadoRequisicionEditable(data?.CORR_ESTADO_REQUISICION);
	}

	// Qué hace: Controla la visibilidad del ícono Eliminar en la grilla principal.
	// Cómo lo hace: Solo permite eliminar si el usuario tiene permiso D y la requisición está en Borrador (1) o Devuelta (3).
	override getPermiteDele(e: any): boolean {
		const data = e?.row?.data ?? e?.data;
		return this.permiteDele && this.service.esEstadoRequisicionEditable(data?.CORR_ESTADO_REQUISICION);
	}

	//#endregion

	inicializaOpciones() {}

	llenaComboBox() {
		this.syncBarraFiltros();
		//this.getAllDepartamento();
		this.getCORR_TIPO_MODALIDAD();
		this.getCORR_TIPO_CONTRATACION();
		this.getCORR_TIPO_VACANTE();
		this.getLOGIN_SISTEMA();
		this.getCORR_UNIDAD();
	}	

	//listado de catalogos
	getLOGIN_SISTEMA() {
		this.appInfoService
			.getLookUp('SC_REQUISICION_PERSONAL', 'SEG_USUARIO', 'GetLOGIN_SISTEMA', undefined, environment.UrlSEGURIDADAPI)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.mLOGIN_SISTEMA = response.Data;
					}
				},
				error: (error: any) => {
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	getCORR_TIPO_MODALIDAD(){
		this.appInfoService
		.getLookUp('SC_REQUISICION_PERSONAL', 'SC_TIPO_MODALIDAD', 'GetCORR_TIPO_MODALIDAD', undefined, environment.UrlSELECCIONCONTRATACIONAPI)
		.pipe(take(1))
		.subscribe({
			next: (response: any) => {
				if (response.Result) {
					this.mCORR_TIPO_MODALIDAD = response.Data;
				}
			},
			error: (error: any) => {
				this.notifyFx(error, NotifyType.Error);
				//this.messageService.add({ severity: 'error', summary: 'Error', detail: error.message });
			},
		});
	}

	// Qué hace: Obtiene el catálogo de tipos de contratación y sincroniza la visibilidad de tiempo de contrato.
	// Cómo lo hace: Consulta el endpoint vía getLookUp, asigna la lista a mCORR_TIPO_CONTRATACION y re-sincroniza si ya hay un modelo cargado.
	getCORR_TIPO_CONTRATACION(){
		this.appInfoService
		.getLookUp('SC_REQUISICION_PERSONAL', 'SC_TIPO_CONTRATACION', 'GetCORR_TIPO_CONTRATACION', undefined, environment.UrlSELECCIONCONTRATACIONAPI)
		.pipe(take(1))
		.subscribe({
			next: (response: any) => {
				if (response.Result) {
					this.mCORR_TIPO_CONTRATACION = response.Data;
					if (this.model?.CORR_TIPO_CONTRATACION) {
						this.sincronizarVisibilidadTiempoContrato();
					}
				}
			},
			error: (error: any) => {
				this.notifyFx(error, NotifyType.Error);
				//this.messageService.add({ severity: 'error', summary: 'Error', detail: error.message });
			},
		});
	}

	getCORR_TIPO_VACANTE(){
		this.appInfoService
		.getLookUp('SC_REQUISICION_PERSONAL', 'SC_TIPO_VACANTE', 'GetCORR_TIPO_VACANTE', undefined, environment.UrlSELECCIONCONTRATACIONAPI)
		.pipe(take(1))
		.subscribe({
			next: (response: any) => {
				if (response.Result) {
					this.mCORR_TIPO_VACANTE = response.Data;
					// Qué hace: Si el formulario está abierto, sincroniza la visibilidad y carga de sustituto.
					// Cómo lo hace: Invoca sincronizarVisibilidadEmpleadoSustituto una vez disponible el catálogo.
					if (this.isForm()) {
						this.sincronizarVisibilidadEmpleadoSustituto();
					}
				}
			},
			error: (error: any) => {
				this.notifyFx(error, NotifyType.Error);
				//this.messageService.add({ severity: 'error', summary: 'Error', detail: error.message });
			},
		});
	}

	// Qué hace: Consulta la unidad organizativa desde el endpoint de lectura para modo consulta.
	// Cómo lo hace: Llama a SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES/GetCORR_UNIDAD_LECTURA pasando el CORR_UNIDAD de la requisición.
	getCORR_UNIDAD_LECTURA(corrUnidad?: number): void {
		if (!corrUnidad || corrUnidad <= 0) {
			this.mCORR_UNIDAD_LECTURA = [];
			return;
		}
		this.appInfoService
			.getLookUp(
				'SC_REQUISICION_PERSONAL',
				'SC_ORGANIGRAMA_ESTRUCTURAL_UNIDADES',
				'GetCORR_UNIDAD_LECTURA',
				[{ Parameter: 'CORR_UNIDAD', Value: corrUnidad }],
				environment.UrlSELECCIONCONTRATACIONAPI
			)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.mCORR_UNIDAD_LECTURA = response?.Result ? (response.Data ?? []) : [];
				},
				error: (error: any) => {
					this.mCORR_UNIDAD_LECTURA = [];
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	getCORR_UNIDAD() {
		this.appInfoService
			.getLookUp(
				'SC_REQUISICION_PERSONAL',
				'SC_UNIDADES_USUARIO',
				'GetCORR_UNIDAD',
				undefined,
				environment.UrlSELECCIONCONTRATACIONAPI
			)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (!response?.Result || !Array.isArray(response.Data)) {
						this.mCORR_UNIDAD = [];
						this.syncBarraFiltros();
						if (response?.Result === false && response?.ErrorMessage) {
							this.notifyFx(response.ErrorMessage, NotifyType.Error);
						}
						return;
					}
					this.mCORR_UNIDAD = this.mapUnidadesUsuarioLookup(response.Data);
					this.syncBarraFiltros();
				},
				error: (error: any) => {
					this.mCORR_UNIDAD = [];
					this.syncBarraFiltros();
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	// Qué hace: Mapea y filtra las unidades disponibles para el usuario en la requisición.
	// Cómo lo hace: Si el usuario tiene unidades hijas a cargo, excluye su propia unidad directa (padre) para que solo solicite en las dependencias operativas, manteniendo su unidad si no tiene hijas a cargo o si fue configurada manualmente.
	private mapUnidadesUsuarioLookup(data: any[]): any[] {
		const vistos = new Set<number>();
		const tieneHijasACargo = (data ?? []).some(
			(x: any) => x.ES_HIJA_A_CARGO === true || x.ES_HIJA_A_CARGO === 1
		);

		return (data ?? [])
			.filter((item: any) => {
				const esHijaACargo = item.ES_HIJA_A_CARGO === true || item.ES_HIJA_A_CARGO === 1;
				const esConfigurada = item.ES_CONFIGURADA === true || item.ES_CONFIGURADA === 1;
				// Si el usuario tiene hijas a cargo, se omite su unidad directa padre para solicitar personal solo en sus unidades operativas
				if (tieneHijasACargo && !esHijaACargo && !esConfigurada) {
					return false;
				}
				return true;
			})
			.map((item: any) => {
				const nombre = (item.NOMBRE_UNIDAD ?? '').trim();
				const esHijaACargo = item.ES_HIJA_A_CARGO === true || item.ES_HIJA_A_CARGO === 1;
				const esPuesto = item.ES_POR_PUESTO === true || item.ES_POR_PUESTO === 1;
				return {
					CORR_UNIDAD: Number(item.CORR_UNIDAD),
					CODIGO_UNIDAD: (item.CODIGO_UNIDAD ?? '').trim(),
					NOMBRE_UNIDAD: nombre,
					NOMBRE_UNIDAD_CATALOGO: nombre,
					ES_POR_PUESTO: esPuesto,
					CORR_PUESTO: item.CORR_PUESTO,
				};
			})
			.filter((item: any) => {
				const corr = Number(item.CORR_UNIDAD);
				if (!corr || corr <= 0 || vistos.has(corr)) {
					return false;
				}
				vistos.add(corr);
				return true;
			});
	}

	private syncBarraFiltros(): void {
		this.barraFiltroUnidad = {
			label: 'Unidad',
			model: this.mCORR_UNIDAD ?? [],
			value: this.filtroCorrUnidad ?? 0,
			valueExpr: 'CORR_UNIDAD',
			displayExpr: 'NOMBRE_UNIDAD',
			lookupColumns: this.unidadLookupColumns,
			selectedRowKeys: this.selectedLookUpUnidadFiltro,
			showClearButton: true,
			dropDownWidth: 300,
			width: 350,
			todosOption: { CORR_UNIDAD: 0, NOMBRE_UNIDAD: 'Todos', NOMBRE_UNIDAD_CATALOGO: 'Todos' },
			clearResetsTo: 0,
		};
	}

	getCORR_PUESTO(corrUnidad?: number): void {
		const unidad = corrUnidad ?? this.model?.CORR_UNIDAD;
		if (!unidad || unidad <= 0) {
			this.mCORR_PUESTO = [];
			return;
		}

		this.appInfoService
			.getLookUp(
				'SC_REQUISICION_PERSONAL',
				'GEN_UNIDADES_PUESTO',
				'GetCORR_PUESTO',
				[{ Parameter: 'CORR_UNIDAD', Value: unidad }],
				environment.UrlGENERALAPI
			)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						const puestos = response.Data ?? [];
						const unidadActual = (this.mCORR_UNIDAD_LECTURA?.length ? this.mCORR_UNIDAD_LECTURA : this.mCORR_UNIDAD).find(
							(u: any) => u.CORR_UNIDAD === unidad
						);
						// Qué hace: Excluye el puesto que el usuario desempeña en la unidad (puesto de jefatura/coordinación).
						// Cómo lo hace: Compara CORR_PUESTO de la unidad del usuario con cada puesto devuelto; solo lo excluye si no es el puesto ya guardado previamente.
						if (unidadActual?.ES_POR_PUESTO && unidadActual?.CORR_PUESTO) {
							this.mCORR_PUESTO = puestos.filter(
								(p: any) =>
									p.CORR_PUESTO !== unidadActual.CORR_PUESTO ||
									p.CORR_PUESTO === this.model?.CORR_PUESTO
							);
						} else {
							this.mCORR_PUESTO = puestos;
						}
					} else {
						this.mCORR_PUESTO = [];
						this.notifyFx(response.ErrorMessage, NotifyType.Error);
					}
				},
				error: (error: any) => {
					this.mCORR_PUESTO = [];
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	getCORR_DESCRIPTOR_PUESTO(corrUnidad?: number, corrPuesto?: number): void {
		const unidad = corrUnidad ?? this.model?.CORR_UNIDAD;
		const puesto = corrPuesto ?? this.model?.CORR_PUESTO;
		if (!unidad || unidad <= 0 || !puesto || puesto <= 0) {
			this.mCORR_DESCRIPTOR_PUESTO = [];
			return;
		}

		this.service
			.getDescriptorPuesto({ CORR_UNIDAD: unidad, CORR_PUESTO: puesto })
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.mCORR_DESCRIPTOR_PUESTO = response.Data ?? [];
					} else {
						this.mCORR_DESCRIPTOR_PUESTO = [];
						this.notifyFx(response.ErrorMessage, NotifyType.Error);
					}
				},
				error: (error: any) => {
					this.mCORR_DESCRIPTOR_PUESTO = [];
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	// Qué hace: Consulta los empleados activos que laboran en la misma unidad y puesto de la requisición.
	// Cómo lo hace: Llama al endpoint GetCORR_EMPLEADO_SUSTITUTO_SC_REQUISICION_PERSONAL pasando CORR_UNIDAD y CORR_PUESTO.
	getCORR_EMPLEADO_SUSTITUTO(corrUnidad?: number, corrPuesto?: number): void {
		const unidad = corrUnidad ?? this.model?.CORR_UNIDAD;
		const puesto = corrPuesto ?? this.model?.CORR_PUESTO;
		if (!unidad || unidad <= 0 || !puesto || puesto <= 0) {
			this.mCORR_EMPLEADO_SUSTITUTO = [];
			return;
		}

		this.appInfoService
			.getLookUp(
				'SC_REQUISICION_PERSONAL',
				'GEN_EMPLEADO_PUESTO',
				'GetCORR_EMPLEADO_SUSTITUTO',
				[
					{ Parameter: 'CORR_UNIDAD', Value: unidad },
					{ Parameter: 'CORR_PUESTO', Value: puesto },
				],
				environment.UrlGENERALAPI
			)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.mCORR_EMPLEADO_SUSTITUTO = response?.Result ? (response.Data ?? []) : [];
				},
				error: (error: any) => {
					this.mCORR_EMPLEADO_SUSTITUTO = [];
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	/** En edición/consulta: carga puestos, descriptores y empleados sustitutos según valores del registro. */
	precargarCascadaUnidadPuestoDescriptor(): void {
		const unidad = this.model?.CORR_UNIDAD;
		const puesto = this.model?.CORR_PUESTO;
		if (!unidad || unidad <= 0) {
			this.mCORR_PUESTO = [];
			this.mCORR_DESCRIPTOR_PUESTO = [];
			this.mCORR_EMPLEADO_SUSTITUTO = [];
			return;
		}
		this.getCORR_PUESTO(unidad);
		if (puesto && puesto > 0) {
			this.getCORR_DESCRIPTOR_PUESTO(unidad, puesto);
			this.getCORR_EMPLEADO_SUSTITUTO(unidad, puesto);
		} else {
			this.mCORR_DESCRIPTOR_PUESTO = [];
			this.mCORR_EMPLEADO_SUSTITUTO = [];
		}
	}


	fillParam(xCORR_REQUISICION?: number): any {
		if (xCORR_REQUISICION == undefined) {
			xCORR_REQUISICION = 0;
		}
		return {
			CORR_REQUISICION_PERSONAL: xCORR_REQUISICION,
		};
	}

	override fillData(xModel?: ScRequisicionPersonal): ScRequisicionPersonal {
		if (xModel !== undefined) {
			return {
				CORR_EMPRESA: xModel.CORR_EMPRESA,
				CORR_REQUISICION_PERSONAL: xModel.CORR_REQUISICION_PERSONAL,
				CORR_DESCRIPTOR_PUESTO: xModel.CORR_DESCRIPTOR_PUESTO,
				CORR_UNIDAD: xModel.CORR_UNIDAD,
				NOMBRE_UNIDAD: xModel.NOMBRE_UNIDAD,
				CORR_PUESTO: xModel.CORR_PUESTO,
				CORR_TIPO_MODALIDAD: xModel.CORR_TIPO_MODALIDAD,
				CORR_TIPO_CONTRATACION: xModel.CORR_TIPO_CONTRATACION,
				CORR_TIPO_VACANTE: xModel.CORR_TIPO_VACANTE,
				CANTIDAD_PLAZAS: xModel.CANTIDAD_PLAZAS,
				PLAZAS_CUBIERTAS: xModel.PLAZAS_CUBIERTAS,
				FECHA_REQUISICION: xModel.FECHA_REQUISICION,
				JUSTIFICACION: xModel.JUSTIFICACION,
				// Qué hace: Normaliza el empleado sustituto a número para que el app-data-lookup haga match con el catálogo numérico.
				// Cómo lo hace: Convierte el valor a Number si no es nulo/vacío, o asigna null.
				CORR_EMPLEADO_SUSTITUTO:
					xModel.CORR_EMPLEADO_SUSTITUTO != null &&
					xModel.CORR_EMPLEADO_SUSTITUTO !== '' &&
					!isNaN(Number(xModel.CORR_EMPLEADO_SUSTITUTO)) &&
					Number(xModel.CORR_EMPLEADO_SUSTITUTO) > 0
						? Number(xModel.CORR_EMPLEADO_SUSTITUTO)
						: null,
				SALARIO: xModel.SALARIO,
				CORR_ESTADO_REQUISICION: xModel.CORR_ESTADO_REQUISICION,
				FECHA_APROBACION: xModel.FECHA_APROBACION,
				FECHA_CIERRE: xModel.FECHA_CIERRE,
				TIEMPO_CONTRATO: xModel.TIEMPO_CONTRATO,
				HORARIO: xModel.HORARIO,
				ES_PERMANENTE: xModel.ES_PERMANENTE,
				REQUIERE_SUSTITUCION: xModel.REQUIERE_SUSTITUCION,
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
			CORR_REQUISICION_PERSONAL: 0,
			CORR_DESCRIPTOR_PUESTO: 0,
			CORR_UNIDAD: 0,
			CORR_PUESTO: 0,
			CORR_TIPO_MODALIDAD: 0,
			CORR_TIPO_CONTRATACION: 0,
			CORR_TIPO_VACANTE: 0,
			// Qué hace: Inicializa la cantidad de plazas requeridas por defecto en 1.
			// Cómo lo hace: Asigna el valor 1 a CANTIDAD_PLAZAS en el modelo base para nuevos registros.
			CANTIDAD_PLAZAS: 1,
			PLAZAS_CUBIERTAS: 0,
			FECHA_REQUISICION: new Date(),
			JUSTIFICACION: '',
			CORR_EMPLEADO_SUSTITUTO: null,
			SALARIO: 0,
			CORR_ESTADO_REQUISICION: 1, // Default: Borrador
			FECHA_APROBACION: null,
			FECHA_CIERRE: null,
			TIEMPO_CONTRATO: 0,
			HORARIO: '',
			ES_PERMANENTE: true, // Nuevo: ocultar TIEMPO_CONTRATO hasta elegir contratación
			REQUIERE_SUSTITUCION: false, // Nuevo: ocultar sustituto hasta elegir vacante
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
				this.modelsListadoCompleto = Array.isArray(this.models) ? [...this.models] : [];
				this.aplicarFiltrosListado(resetPage);
				this.abrirDesdeQueryCorr();
			},
		});
	}

	private aplicarFiltrosListado(_resetPage = false): void {
		let rows = Array.isArray(this.modelsListadoCompleto) ? [...this.modelsListadoCompleto] : [];
		const corrUnidad = Number(this.filtroCorrUnidad);
		if (corrUnidad > 0) {
			rows = rows.filter((row) => Number(row.CORR_UNIDAD) === corrUnidad);
		}
		this.models = rows;
	}

	onFiltroUnidadChanged(value: any): void {
		const corr = Number(value);
		this.filtroCorrUnidad = corr > 0 ? corr : 0;
		this.syncBarraFiltros();
		if (this.isBrowse()) {
			this.aplicarFiltrosListado(true);
		}
	}

	selectedLookUpUnidadFiltro(vRow: any): number {
		return Number(vRow?.[0]?.CORR_UNIDAD ?? 0);
	}

	override AsignaStatus(xEstado: UpdateType): void {
		super.AsignaStatus(xEstado);
		if (xEstado === UpdateType.Browse) {
			this.syncBarraFiltros();
			this.aplicarFiltrosListado(false);
		}
	}

	/**
	 * Deep link desde bandeja: /sc-requisicion-personal?corr=N
	 * Abre el registro (edición si Borrador/Devuelta + permiso U; si no, consulta).
	 */
	private abrirDesdeQueryCorr(): void {
		const corr = Number(this.router.snapshot.queryParamMap.get('corr') ?? 0);
		if (!(corr > 0)) {
			return;
		}

		const row = (this.models as ScRequisicionPersonal[]).find(
			(item) => Number(item.CORR_REQUISICION_PERSONAL) === corr
		);

		if (!row) {
			this.notifyFx(
				`No se encontró la requisición ${corr} o no tiene acceso a ella.`,
				NotifyType.Warning,
				{ raw: true }
			);
			this.limpiarQueryCorr();
			return;
		}

		this.editarClick({ data: row });
		this.limpiarQueryCorr();
	}

	private limpiarQueryCorr(): void {
		void this.navRouter.navigate([], {
			relativeTo: this.router,
			queryParams: { corr: null },
			queryParamsHandling: 'merge',
			replaceUrl: true,
		});
	}

	// Qué hace: guarda la requisición en la base de datos (creación o actualización) y permanece en el formulario en modo edición.
	// Cómo lo hace: valida el formulario, ejecuta insert o update en el servicio y al recibir respuesta exitosa normaliza los datos con fillData (convirtiendo CORR_EMPLEADO_SUSTITUTO a número y preservando flags UI), cambia el estado a UpdateType.Update y refresca observadores y sustitutos.
	guardar(): void {
		// Solo Borrador/Observada (o alta nueva). En consulta / estados cerrados no hay Guardar.
		if (this.banderaMtto !== UpdateType.Add
			&& !this.service.esEstadoRequisicionEditable(this.model?.CORR_ESTADO_REQUISICION)) {
			this.notifyFx(
				'Solo se puede modificar una requisición en Borrador u Observada.',
				NotifyType.Warning
			);
			return;
		}

		if (!this.isForm()) {
			return;
		}

		if (!this.service.esValido(this.model, this.notifyFx.bind(this))) {
			return;
		}

		this.loadingVisible = true;
		if (this.banderaMtto === UpdateType.Add) {
			this.service
				.insert(this.model)
				.pipe(take(1))
				.subscribe({
					next: (response: any) => {
						if (response.Result) {
							const esPermanente = this.model?.ES_PERMANENTE;
							const requiereSustitucion = this.model?.REQUIERE_SUSTITUCION;
							// Qué hace: actualiza la lista maestra completa y la lista de la grilla en memoria con el nuevo registro.
							// Cómo lo hace: agrega response.Data al inicio de modelsListadoCompleto y models para conservar el registro al regresar al modo Browse.
							this.modelsListadoCompleto = [response.Data, ...(this.modelsListadoCompleto ?? [])];
							this.models = [response.Data, ...(this.models ?? [])];
							const formattedModel = this.fillData(response.Data);
							formattedModel.ES_PERMANENTE = esPermanente !== undefined ? esPermanente : true;
							formattedModel.REQUIERE_SUSTITUCION = requiereSustitucion !== undefined ? requiereSustitucion : false;
							this.model = formattedModel;
							this.modelUpdate = { ...this.model };
							this.AsignaStatus(UpdateType.Update);
							this.cargarObservadores();
							if (this.model.REQUIERE_SUSTITUCION && this.model.CORR_UNIDAD && this.model.CORR_PUESTO && !this.mCORR_EMPLEADO_SUSTITUTO?.length) {
								this.getCORR_EMPLEADO_SUSTITUTO(this.model.CORR_UNIDAD, this.model.CORR_PUESTO);
							}
							setTimeout(() => {
								this.sincronizarVisibilidadTiempoContrato();
								this.sincronizarVisibilidadEmpleadoSustituto();
							}, 0);
							this.notifyFx('Registro creado con exito!', NotifyType.Success);
						} else {
							this.notifyFx(response.ErrorMessage, NotifyType.Error);
						}
						this.loadingVisible = false;
					},
					error: (error: any) => {
						this.notifyFx(error, NotifyType.Error);
						this.loadingVisible = false;
					},
				});
		} else if (this.banderaMtto === UpdateType.Update) {
			this.service
				.update(this.model)
				.pipe(take(1))
				.subscribe({
					next: (response: any) => {
						if (response.Result) {
							const esPermanente = this.model?.ES_PERMANENTE;
							const requiereSustitucion = this.model?.REQUIERE_SUSTITUCION;
							const formattedModel = this.fillData(response.Data);
							formattedModel.ES_PERMANENTE = esPermanente !== undefined ? esPermanente : true;
							formattedModel.REQUIERE_SUSTITUCION = requiereSustitucion !== undefined ? requiereSustitucion : false;
							this.model = formattedModel;
							this.modelUpdate = { ...this.model };
							// Qué hace: sincroniza el registro modificado tanto en la grilla activa como en el listado maestro completo.
							// Cómo lo hace: busca por CORR_REQUISICION_PERSONAL en models y modelsListadoCompleto y reemplaza el elemento con response.Data.
							const vIndex = this.models.findIndex((item: any) => item.CORR_REQUISICION_PERSONAL === response.Data.CORR_REQUISICION_PERSONAL);
							if (vIndex >= 0) {
								this.models[vIndex] = response.Data;
							}
							const vIndexCompleto = (this.modelsListadoCompleto ?? []).findIndex((item: any) => item.CORR_REQUISICION_PERSONAL === response.Data.CORR_REQUISICION_PERSONAL);
							if (vIndexCompleto >= 0) {
								this.modelsListadoCompleto[vIndexCompleto] = response.Data;
							}
							this.AsignaStatus(UpdateType.Update);
							if (this.model.REQUIERE_SUSTITUCION && this.model.CORR_UNIDAD && this.model.CORR_PUESTO && !this.mCORR_EMPLEADO_SUSTITUTO?.length) {
								this.getCORR_EMPLEADO_SUSTITUTO(this.model.CORR_UNIDAD, this.model.CORR_PUESTO);
							}
							setTimeout(() => {
								this.sincronizarVisibilidadTiempoContrato();
								this.sincronizarVisibilidadEmpleadoSustituto();
							}, 0);
							this.notifyFx('Registro modificado con exito!', NotifyType.Success);
						} else {
							this.notifyFx(response.ErrorMessage, NotifyType.Error);
						}
						this.loadingVisible = false;
					},
					error: (error: any) => {
						this.notifyFx(error, NotifyType.Error);
						this.loadingVisible = false;
					},
				});
		}
	}

	override cancelar(): void {
			this.mCORR_UNIDAD_LECTURA = [];
		super.cancelar((item: any) => item.CORR_REQUISICION_PERSONAL === this.modelUpdate.CORR_REQUISICION_PERSONAL);
	}

	// Qué hace: Elimina una requisición de la base de datos y actualiza la lista local.
	// Cómo lo hace: Valida que esté en Borrador o Devuelta antes de enviar la petición de eliminación al servicio.
	rowRemoving(e: any) {
		if (!this.service.esEstadoRequisicionEditable(e?.data?.CORR_ESTADO_REQUISICION)) {
			e.cancel = true;
			this.notifyFx(
				'Solo se puede eliminar una requisición en estado Borrador o Devuelta.',
				NotifyType.Warning
			);
			return;
		}

		this.service
			.delete(this.fillParam(e.data.CORR_REQUISICION_PERSONAL))
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						const key = e.data.CORR_REQUISICION_PERSONAL;
						this.modelsListadoCompleto = (this.modelsListadoCompleto ?? []).filter(
							(item: any) => item.CORR_REQUISICION_PERSONAL !== key
						);
						this.models = this.models.filter(
							(item: any) => item.CORR_REQUISICION_PERSONAL !== key
						);
						this.notifyFx('Registro eliminado con exito!', NotifyType.Success);
					} else {
						e.cancel = true;
						this.notifyFx(response.ErrorMessage, NotifyType.Error);
					}
				},
				error: (error: any) => {
					e.cancel = true;
					this.notifyFx(error?.message ?? error, NotifyType.Error);
				},
			});
	}

	/**
	 * Eliminar un observador de la requisición.
	 * Valida que no sea de TIPO_OBSERVADOR = 'DEFECTO'; si lo es, no permite eliminar.
	 * Solo requiere CORR_REQUISICION_OBSERVADORES para eliminar y luego refresca el grid.
	 */
	rowRemovingObservador(data: any): void {
		if (!data) {
			return;
		}

		if ((data.TIPO_OBSERVADOR || '').trim().toUpperCase() === 'DEFECTO') {
			this.messageService.add({
				severity: 'warn',
				summary: 'Validación',
				detail: 'No se puede eliminar porque es un observador por defecto.',
			});
			return;
		}

		this.confirmaAccion('Confirmación', '¿Está seguro de eliminar el observador seleccionado?', () => {
			this.loadingVisible = true;
			this.observadoresService
				.delete({ CORR_REQUISICION_OBSERVADORES: data.CORR_REQUISICION_OBSERVADORES })
				.pipe(take(1))
				.subscribe({
					next: (response: any) => {
						if (response.Result) {
							this.messageService.add({
								severity: 'success',
								summary: 'Éxito',
								detail: 'Observador eliminado con éxito.',
							});
							this.cargarObservadores();
						} else {
							this.messageService.add({
								severity: 'warn',
								summary: 'Validación',
								detail: response.ErrorMessage,
							});
						}
						this.loadingVisible = false;
					},
					error: (error: any) => {
						this.messageService.add({
							severity: 'error',
							summary: 'Error',
							detail: error,
						});
						this.loadingVisible = false;
					},
				});
		});
	}
				

	override bloquear(): void {
		this.readOnly = true;
		this.dataForm?.instance?.getEditor('CORR_REQUISICION_PERSONAL')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('FECHA_REQUISICION')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('CORR_DESCRIPTOR')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('CORR_DEPARTAMENTO')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('CORR_PUESTO')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('CORR_TIPO_MODALIDAD')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('CORR_TIPO_CONTRATACION')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('CORR_TIPO_VACANTE')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('TIEMPO_CONTRATO')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('HORARIO')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('CORR_EMPLEADO_SUSTITUTO')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('FECHA_CIERRE')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('FECHA_APROBACION')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('CANTIDAD_PLAZAS')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('PLAZAS_CUBIERTAS')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('SALARIO')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('SALARIO_MINIMO')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('SALARIO_MAXIMO')?.option('readOnly', true);
		this.dataForm?.instance?.getEditor('JUSTIFICACION')?.option('readOnly', true);
	}

	override habilitar(): void {
		this.readOnly = false;
	}

	/** Envía la requisición al flujo de aprobación (Borrador/Devuelta → En Aprobación). */
	async enviarRequisicion(): Promise<void> {
		if (this.enviandoRequisicion) {
			return;
		}

		const motivo = this.motivoNoPuedeEnviarRequisicion();
		if (motivo) {
			this.notifyFx(motivo, NotifyType.Warning);
			return;
		}

		const aceptar = await confirm(
			'¿Desea enviar esta requisición a aprobación?',
			'Enviar requisición',
		);
		if (!aceptar) {
			return;
		}

		const corr = Number(this.model?.CORR_REQUISICION_PERSONAL) || 0;
		const observacion =
			'Se envió la requisición de personal a aprobación.';

		this.enviandoRequisicion = true;
		this.loadingVisible = true;

		this.service
			.autoriza({
				CORR_REQUISICION_PERSONAL: corr,
				OPERACION: OPERACION_FLUJO_REQUISICION.ENVIAR,
				OBSERVACION: observacion,
				CORR_UNIDAD_DOCUMENTO: null,
			})
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.enviandoRequisicion = false;
					this.loadingVisible = false;

					if (response?.Result && response.ErrorCode === 0) {
						const row = response.Data as ScRequisicionPersonal;
						if (row) {
							this.model = this.fillData(row);
							this.modelUpdate = this.fillData(row);
							// Qué hace: actualiza el estado de la requisición enviada en ambas listas en memoria.
							// Cómo lo hace: actualiza el registro por CORR_REQUISICION_PERSONAL en models y modelsListadoCompleto antes de cambiar a Browse.
							const idx = this.models?.findIndex(
								(m: any) => m.CORR_REQUISICION_PERSONAL === corr
							);
							if (idx >= 0) {
								this.models[idx] = { ...this.models[idx], ...row };
							}
							const idxCompleto = this.modelsListadoCompleto?.findIndex(
								(m: any) => m.CORR_REQUISICION_PERSONAL === corr
							);
							if (idxCompleto >= 0) {
								this.modelsListadoCompleto[idxCompleto] = { ...this.modelsListadoCompleto[idxCompleto], ...row };
							}
						}
						this.cargarBitacora();
						this.notifyFx(
							'La requisición se envió a aprobación correctamente.',
							NotifyType.Success,
						);
						this.AsignaStatus(UpdateType.Browse);
					} else {
						this.notifyFx(
							response?.ErrorMessage || 'No se pudo enviar la requisición a aprobación.',
							NotifyType.Warning,
							{ raw: true },
						);
					}
				},
				error: (error: any) => {
					this.enviandoRequisicion = false;
					this.loadingVisible = false;
					const mensaje = this.extraerMensajeErrorAutoriza(error);
					this.notifyFx(mensaje, NotifyType.Warning, { raw: true });
				},
			});
	}

	/** Motivo por el que no se puede enviar; null si puede mostrarse/ejecutarse. */
	private motivoNoPuedeEnviarRequisicion(): string | null {
		if (this.isBrowse()) {
			return 'Abra una requisición para enviarla a aprobación.';
		}

		if ((this.model?.CORR_REQUISICION_PERSONAL ?? 0) <= 0) {
			return 'Guarde la requisición antes de enviarla a aprobación.';
		}

		const estado = this.model?.CORR_ESTADO_REQUISICION ?? 1;
		// 1 = Borrador, 3 = Observada (puede reenviarse). Visible también en consulta (sin Guardar).
		if (!this.service.esEstadoRequisicionEnviable(estado)) {
			return 'Solo se puede enviar una requisición en Borrador u Observada.';
		}

		return null;
	}

	/** Extrae mensaje usable del error HTTP / interceptor de Autoriza. */
	private extraerMensajeErrorAutoriza(error: any): string {
		if (typeof error === 'string') {
			return error.replace(/^\s*Error:\s*/i, '').trim();
		}
		const msg =
			error?.error?.ErrorMessage ||
			error?.ErrorMessage ||
			error?.message ||
			'';
		return (
			String(msg).replace(/^\s*Error:\s*/i, '').trim() ||
			'No se pudo enviar la requisición a aprobación.'
		);
	}

	// Qué hace: Retorna la etiqueta descriptiva de estado para el chip del formulario.
	// Cómo lo hace: Invoca el servicio enviando CORR_ESTADO_REQUISICION y NOMBRE_ESTADO_FLUJO del modelo activo.
	getEstadoRequisicionLabel(corrEstado?: number, nombreEstadoFlujo?: string): string {
		return this.service.getEstadoRequisicionLabel(
			corrEstado ?? this.model?.CORR_ESTADO_REQUISICION,
			nombreEstadoFlujo ?? this.model?.NOMBRE_ESTADO_FLUJO
		);
	}

	// Qué hace: Retorna la clase CSS de color para el chip del formulario.
	// Cómo lo hace: Invoca el servicio enviando CORR_ESTADO_REQUISICION y NOMBRE_ESTADO_FLUJO del modelo activo.
	getEstadoRequisicionBadgeClass(corrEstado?: number, nombreEstadoFlujo?: string): string {
		return this.service.getEstadoRequisicionBadgeClass(
			corrEstado ?? this.model?.CORR_ESTADO_REQUISICION,
			nombreEstadoFlujo ?? this.model?.NOMBRE_ESTADO_FLUJO
		);
	}

	override setFocus() {
		setTimeout(() => {
			this.dataForm.instance.getEditor('MODALIDAD_NOMBRE')?.focus();
		});
	}

	selectedLookUpLista(vRow: any): any {
		return vRow[0].Key;
	}

	selectedLookUpNumerico(vRow: any): any {
		return parseInt(vRow[0].Key, 10);
	}

	selectedLookUpCORR_TIPO_MODALIDAD(vRow: any): any {
		return vRow[0].CORR_TIPO_MODALIDAD;
	}

	selectedLookUpLOGIN_SISTEMA(vRow: any): any {
		return vRow[0].LOGIN_SISTEMA;
	}

	/**
	 * Cascada: unidad → limpia puesto, descriptor y sustituto; carga puestos de la unidad.
	 * Arrow function para conservar this (se pasa a app-data-lookup).
	 */
	selectedLookUpCORR_UNIDAD = (vRow: any): any => {
		const corrUnidad = vRow[0].CORR_UNIDAD;
		this.model.CORR_PUESTO = 0;
		this.model.CORR_DESCRIPTOR_PUESTO = 0;
		this.model.CORR_EMPLEADO_SUSTITUTO = null;
		this.mCORR_PUESTO = [];
		this.mCORR_DESCRIPTOR_PUESTO = [];
		this.mCORR_EMPLEADO_SUSTITUTO = [];
		setTimeout(() => this.getCORR_PUESTO(corrUnidad), 0);
		return corrUnidad;
	};

	/**
	 * Cascada: puesto → limpia descriptor y sustituto; carga descriptores y sustitutos de unidad + puesto.
	 */
	selectedLookUpCORR_PUESTO = (vRow: any): any => {
		const corrPuesto = vRow[0].CORR_PUESTO;
		this.model.CORR_DESCRIPTOR_PUESTO = 0;
		this.model.CORR_EMPLEADO_SUSTITUTO = null;
		this.mCORR_DESCRIPTOR_PUESTO = [];
		this.mCORR_EMPLEADO_SUSTITUTO = [];
		setTimeout(
			() => {
				this.getCORR_DESCRIPTOR_PUESTO(this.model.CORR_UNIDAD, corrPuesto);
				this.getCORR_EMPLEADO_SUSTITUTO(this.model.CORR_UNIDAD, corrPuesto);
			},
			0
		);
		return corrPuesto;
	};

	/**
	 * Al elegir descriptor: retorna CORR_DESCRIPTOR_PUESTO.
	 */
	selectedLookUpCORR_DESCRIPTOR_PUESTO = (vRow: any): any => {
		return vRow[0].CORR_DESCRIPTOR_PUESTO;
	};

	// Qué hace: retorna el correlativo numérico de empleado seleccionado en el lookup de sustituto.
	// Cómo lo hace: extrae y convierte CORR_EMPLEADO de la fila seleccionada a Number.
	selectedLookUpCORR_EMPLEADO_SUSTITUTO = (vRow: any): any => {
		return Number(vRow[0].CORR_EMPLEADO);
	};

	/**
	 * Arrow function para conservar el contexto del componente (this),
	 * ya que se pasa como referencia a app-data-lookup [selectedRowKeys].
	 * Además de retornar el valor, alterna la visibilidad de TIEMPO_CONTRATO.
	 */
	selectedLookUpCORR_TIPO_CONTRATACION = (vRow: any): any => {
		const corr = vRow[0].CORR_TIPO_CONTRATACION;
		const esPermanente = vRow?.[0]?.ES_PERMANENTE;
		this.model.ES_PERMANENTE = esPermanente === true;
		// Si pasa a permanente, limpiar meses que ya no aplican.
		if (this.model.ES_PERMANENTE) {
			this.model.TIEMPO_CONTRATO = 0;
		}
		// Diferir itemOption: si se ejecuta aquí, el form remonta el template
		// del lookup y el drop-down queda sin texto aunque el model sí tenga valor.
		setTimeout(() => this.aplicarVisibilidadTiempoContrato(esPermanente), 0);
		return corr;
	};

	/**
	 * Muestra TIEMPO_CONTRATO cuando ES_PERMANENTE es distinto de true
	 * (contrato no permanente). Si es permanente, lo oculta.
	 * También ajusta el colSpan de HORARIO para que la fila siempre sume 8
	 * (sin huecos: si queda espacio libre, CORR_EMPLEADO_SUSTITUTO / JUSTIFICACION se encogen).
	 */
	aplicarVisibilidadTiempoContrato(esPermanente: boolean | null | undefined): void {
		const mostrarTiempoContrato = esPermanente !== true;
		const form = this.dataForm?.instance;
		if (!form) {
			return;
		}

		form.itemOption('TIEMPO_CONTRATO', 'visible', mostrarTiempoContrato);
		// Visible: TIEMPO(2)+HORARIO(6)=8
		// Oculto:  HORARIO(8)=8  → filas siguientes (sustituto / justificación) arrancan a colSpan 8
		form.itemOption('HORARIO', 'colSpan', mostrarTiempoContrato ? 5 : 7);
	}

	/**
	 * Sincroniza la visibilidad de TIEMPO_CONTRATO a partir del modelo cargado
	 * (edición/consulta), resolviendo ES_PERMANENTE del tipo de contratación por su código.
	 */
	sincronizarVisibilidadTiempoContrato(): void {
		const corr = this.model?.CORR_TIPO_CONTRATACION;
		const item = (this.mCORR_TIPO_CONTRATACION || []).find(
			(x: any) => Number(x.CORR_TIPO_CONTRATACION) === Number(corr)
		);
		// Sin tipo seleccionado → tratar como permanente (ocultar TIEMPO_CONTRATO)
		const esPermanente = item ? item.ES_PERMANENTE : true;
		this.model.ES_PERMANENTE = esPermanente === true;
		this.aplicarVisibilidadTiempoContrato(esPermanente);
	}

		/**
	 * Arrow function para conservar this (mismo patrón que CORR_TIPO_CONTRATACION).
	 * Evalúa REQUIERE_SUSTITUCION del lookup y muestra/oculta CORR_EMPLEADO_SUSTITUTO.
	 */
	selectedLookUpCORR_TIPO_VACANTE = (vRow: any): any => {
		const corr = vRow[0].CORR_TIPO_VACANTE;
		const requiereSustitucion = vRow?.[0]?.REQUIERE_SUSTITUCION;
		this.model.REQUIERE_SUSTITUCION = requiereSustitucion === true;
		// Si ya no requiere sustitución, limpiar el empleado seleccionado.
		if (!this.model.REQUIERE_SUSTITUCION) {
			this.model.CORR_EMPLEADO_SUSTITUTO = null;
		} else if (!this.mCORR_EMPLEADO_SUSTITUTO?.length && this.model.CORR_UNIDAD && this.model.CORR_PUESTO) {
			this.getCORR_EMPLEADO_SUSTITUTO(this.model.CORR_UNIDAD, this.model.CORR_PUESTO);
		}
		// Diferir itemOption para no remontar el lookup a mitad de la selección
		setTimeout(() => this.aplicarVisibilidadEmpleadoSustituto(requiereSustitucion), 0);
		return corr;
	};

	/**
	 * Muestra CORR_EMPLEADO_SUSTITUTO (colSpan 8) solo cuando REQUIERE_SUSTITUCION === true.
	 * En cualquier otro caso lo oculta.
	 */
	aplicarVisibilidadEmpleadoSustituto(requiereSustitucion: boolean | null | undefined): void {
		const mostrarSustituto = requiereSustitucion === true;
		const form = this.dataForm?.instance;
		if (!form) {
			return;
		}

		form.itemOption('CORR_EMPLEADO_SUSTITUTO', 'visible', mostrarSustituto);
		// Reforzar ancho completo al mostrarse (antes de JUSTIFICACION)
		if (mostrarSustituto) {
			form.itemOption('CORR_EMPLEADO_SUSTITUTO', 'colSpan', 8);
		}
	}

	/**
	 * Sincroniza la visibilidad de CORR_EMPLEADO_SUSTITUTO al editar/consultar,
	 * resolviendo REQUIERE_SUSTITUCION del tipo de vacante por su código.
	 */
	sincronizarVisibilidadEmpleadoSustituto(): void {
		const corr = this.model?.CORR_TIPO_VACANTE;
		const item = (this.mCORR_TIPO_VACANTE || []).find(
			(x: any) => Number(x.CORR_TIPO_VACANTE) === Number(corr)
		);
		// Sin vacante seleccionada → ocultar sustituto
		const requiereSustitucion = item ? item.REQUIERE_SUSTITUCION : false;
		this.model.REQUIERE_SUSTITUCION = requiereSustitucion === true;
		if (requiereSustitucion && this.model?.CORR_UNIDAD && this.model?.CORR_PUESTO && !this.mCORR_EMPLEADO_SUSTITUTO?.length) {
			this.getCORR_EMPLEADO_SUSTITUTO(this.model.CORR_UNIDAD, this.model.CORR_PUESTO);
		}
		this.aplicarVisibilidadEmpleadoSustituto(requiereSustitucion);
	}

	//#region <Workspace Entrevistas — tab Candidatos>

	/** Login de sesión (nameid del token). */
	private getLoginSesion(): string {
		return `${this.appInfoService.getUsuario() ?? ''}`.trim();
	}

	/** Nombre visible del usuario logueado (unique_name del token). */
	private getNombreUsuarioSesion(): string {
		const nombre = `${this.authService.decodedToken?.unique_name ?? ''}`.trim();
		return nombre || this.getLoginSesion();
	}

	// Qué hace: Determina si las entrevistas del candidato deben estar bloqueadas en modo solo lectura.
	// Cómo lo hace: Evalúa si el expediente del candidato ya se encuentra formalmente en estado 5 (Contratado).
	get candidatoEntrevistasSoloLectura(): boolean {
		const corrEstadoExpediente = Number(this.candidatoEntrevistaSeleccionado?.CORR_ESTADO_EXPEDIENTE ?? 0);
		return corrEstadoExpediente === 5;
	}

	// Qué hace: Valida si el usuario actual tiene permisos para gestionar (crear, editar, eliminar o confirmar) una entrevista.
	// Cómo lo hace: Retorna false si el candidato está seleccionado/contratado; de lo contrario verifica que la entrevista sea propia y en estado PROGRAMADA.
	puedeGestionarEntrevista(row?: ScExpedienteEntrevista | null): boolean {
		if (this.candidatoEntrevistasSoloLectura) {
			return false;
		}
		if (!row || (row.CORR_EXPEDIENTE_ENTREVISTA ?? 0) <= 0) {
			return true; // alta nueva
		}
		const esMia =
			`${row.USUARIO_CREA ?? ''}`.trim().toLowerCase() === this.getLoginSesion().toLowerCase();
		const esProgramada =
			`${row.ESTADO_ENTREVISTA ?? ''}`.trim().toUpperCase() === 'PROGRAMADA';
		return esMia && esProgramada;
	}

	abrirWorkspaceEntrevistas(candidato: ScRequisicionPersonalCandidato): void {
		if (!candidato?.CORR_EXPEDIENTE_CANDIDATO || !candidato?.CORR_SOLICITUD_EMPLEO) {
			this.notifyFx(
				'El candidato no tiene expediente/solicitud válidos para registrar entrevistas.',
				NotifyType.Warning
			);
			return;
		}

		this.candidatoEntrevistaSeleccionado = candidato;
		this.entrevistas = [];
		this.nuevaEntrevista();
		this.workspaceDetalleEntrevistasVisible = true;
		setTimeout(() => {
			this.workspaceDetalleEntrevistasAbierto = true;
		}, 20);
		this.consultarEntrevistas();
	}

	/** Cierra el workspace de detalle de entrevistas (desde abajo). */
	cerrarWorkspaceEntrevistas(animar = true): void {
		if (this.workspaceDetalleEntrevistasCloseTimer) {
			clearTimeout(this.workspaceDetalleEntrevistasCloseTimer);
			this.workspaceDetalleEntrevistasCloseTimer = null;
		}

		if (!animar || !this.workspaceDetalleEntrevistasVisible) {
			this.workspaceDetalleEntrevistasAbierto = false;
			this.workspaceDetalleEntrevistasVisible = false;
			this.candidatoEntrevistaSeleccionado = null;
			this.entrevistas = [];
			this.entrevistaReadOnly = false;
			this.cerrarMarcarRealizadaEntrevista();
			this.cerrarAdjuntosEntrevista();
			return;
		}

		this.workspaceDetalleEntrevistasAbierto = false;
		this.workspaceDetalleEntrevistasCloseTimer = setTimeout(() => {
			this.workspaceDetalleEntrevistasVisible = false;
			this.candidatoEntrevistaSeleccionado = null;
			this.entrevistas = [];
			this.entrevistaReadOnly = false;
			this.cerrarMarcarRealizadaEntrevista();
			this.cerrarAdjuntosEntrevista();
			this.workspaceDetalleEntrevistasCloseTimer = null;
		}, 280);
	}

	consultarEntrevistas(): void {
		const corrExpediente = this.candidatoEntrevistaSeleccionado?.CORR_EXPEDIENTE_CANDIDATO ?? 0;
		const corrSolicitud = this.candidatoEntrevistaSeleccionado?.CORR_SOLICITUD_EMPLEO ?? 0;
		const corrRequisicion = this.model?.CORR_REQUISICION_PERSONAL ?? 0;
		if (corrExpediente <= 0 || corrSolicitud <= 0 || corrRequisicion <= 0) {
			this.entrevistas = [];
			return;
		}

		this.service
			.getEntrevistasCandidato(corrExpediente, corrSolicitud, corrRequisicion)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.entrevistas = response?.Result ? response.Data ?? [] : [];
				},
				error: (error: any) => {
					this.entrevistas = [];
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	fillEntrevistaData(xModel?: ScExpedienteEntrevista): ScExpedienteEntrevista {
		if (xModel) {
			return {
				CORR_EMPRESA: xModel.CORR_EMPRESA,
				CORR_EXPEDIENTE_CANDIDATO: xModel.CORR_EXPEDIENTE_CANDIDATO,
				CORR_EXPEDIENTE_ENTREVISTA: xModel.CORR_EXPEDIENTE_ENTREVISTA,
				CORR_SOLICITUD_EMPLEO: xModel.CORR_SOLICITUD_EMPLEO,
				CORR_REQUISICION_PERSONAL: xModel.CORR_REQUISICION_PERSONAL,
				CORR_TIPO_ENTREVISTA: xModel.CORR_TIPO_ENTREVISTA ?? 0,
				TIPO_ENTREVISTA: xModel.TIPO_ENTREVISTA,
				DESCRIPCION_ENTREVISTA: xModel.DESCRIPCION_ENTREVISTA,
				FECHA_ENTREVISTA: xModel.FECHA_ENTREVISTA,
				ENTREVISTADOR: xModel.ENTREVISTADOR,
				ESTADO_ENTREVISTA: xModel.ESTADO_ENTREVISTA,
				RESULTADO_ENTREVISTA: xModel.RESULTADO_ENTREVISTA ?? '',
				RESUMEN_ENTREVISTA: xModel.RESUMEN_ENTREVISTA ?? '',
				USUARIO_CREA: xModel.USUARIO_CREA,
			};
		}

		return {
			CORR_EMPRESA: this.model?.CORR_EMPRESA ?? 1,
			CORR_EXPEDIENTE_CANDIDATO: this.candidatoEntrevistaSeleccionado?.CORR_EXPEDIENTE_CANDIDATO ?? 0,
			CORR_EXPEDIENTE_ENTREVISTA: 0,
			CORR_SOLICITUD_EMPLEO: this.candidatoEntrevistaSeleccionado?.CORR_SOLICITUD_EMPLEO ?? 0,
			CORR_REQUISICION_PERSONAL: this.model?.CORR_REQUISICION_PERSONAL ?? 0,
			CORR_TIPO_ENTREVISTA: 0,
			FECHA_ENTREVISTA: new Date(),
			ENTREVISTADOR: this.getNombreUsuarioSesion(),
			ESTADO_ENTREVISTA: 'PROGRAMADA',
			RESULTADO_ENTREVISTA: '',
			RESUMEN_ENTREVISTA: '',
			USUARIO_CREA: this.getLoginSesion(),
		};
	}

	/** Lookup SC_TIPO_ENTREVISTA para el combo de entrevistas (permiso de esta pantalla). */
	getCORR_TIPO_ENTREVISTA(): void {
		this.appInfoService
			.getLookUp(
				'SC_REQUISICION_PERSONAL',
				'SC_TIPO_ENTREVISTA',
				'GetCORR_TIPO_ENTREVISTA',
				[],
				environment.UrlSELECCIONCONTRATACIONAPI,
			)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.mCORR_TIPO_ENTREVISTA = response?.Result ? response.Data ?? [] : [];
					this.entrevistaItems = this.service.getEntrevistaItems(this.mCORR_TIPO_ENTREVISTA);
				},
				error: () => {
					this.mCORR_TIPO_ENTREVISTA = [];
					this.entrevistaItems = this.service.getEntrevistaItems([]);
				},
			});
	}

	// Qué hace: Inicializa el modelo para una nueva entrevista y ajusta el modo de solo lectura.
	// Cómo lo hace: Establece entrevistaReadOnly en true si el candidato ya fue seleccionado/contratado, o en false para un candidato pendiente.
	nuevaEntrevista(): void {
		this.entrevistaReadOnly = this.candidatoEntrevistasSoloLectura;
		this.entrevistaModel = this.fillEntrevistaData();
		this.syncEntrevistaForm();
	}

	// Qué hace: Carga una entrevista en el formulario superior para edición o consulta.
	// Cómo lo hace: Asigna los datos de la fila y establece entrevistaReadOnly en true si el candidato está seleccionado o si no se tienen permisos de edición.
	editarEntrevista(row: ScExpedienteEntrevista): void {
		if (!row) {
			return;
		}
		this.entrevistaReadOnly = this.candidatoEntrevistasSoloLectura || !this.puedeGestionarEntrevista(row);
		this.entrevistaModel = this.fillEntrevistaData(row);
		this.syncEntrevistaForm();
	}

	onEntrevistaRowClick(e: any): void {
		if (e?.rowType && e.rowType !== 'data') {
			return;
		}
		this.editarEntrevista(e?.data);
	}

	// Qué hace: Valida y envía al backend el registro o actualización de la entrevista.
	// Cómo lo hace: Bloquea la acción si el proceso está guardando, si el formulario está en solo lectura o si el candidato ya fue seleccionado/contratado.
	guardarEntrevista(): void {
		if (this.guardandoEntrevista || this.entrevistaReadOnly || this.candidatoEntrevistasSoloLectura) {
			return;
		}

		if (!this.puedeGestionarEntrevista(this.entrevistaModel)) {
			this.notifyFx(
				'Solo puede editar entrevistas propias en estado Programada.',
				NotifyType.Warning
			);
			return;
		}

		this.entrevistaModel.CORR_EXPEDIENTE_CANDIDATO =
			this.candidatoEntrevistaSeleccionado?.CORR_EXPEDIENTE_CANDIDATO ?? 0;
		this.entrevistaModel.CORR_SOLICITUD_EMPLEO =
			this.candidatoEntrevistaSeleccionado?.CORR_SOLICITUD_EMPLEO ?? 0;
		this.entrevistaModel.CORR_REQUISICION_PERSONAL = this.model?.CORR_REQUISICION_PERSONAL ?? 0;

		if (!this.service.esValidoEntrevista(this.entrevistaModel, this.notifyFx.bind(this))) {
			return;
		}

		const esNuevo = (this.entrevistaModel.CORR_EXPEDIENTE_ENTREVISTA ?? 0) <= 0;
		this.guardandoEntrevista = true;
		const req = esNuevo
			? this.service.insertEntrevistaFromRequisicion(this.entrevistaModel)
			: this.service.updateEntrevistaFromRequisicion(this.entrevistaModel);

		req.pipe(take(1)).subscribe({
			next: (response: any) => {
				this.guardandoEntrevista = false;
				if (!response?.Result) {
					this.notifyFx(
						response?.ErrorMessage || 'No se pudo guardar la entrevista.',
						NotifyType.Error
					);
					return;
				}
				this.notifyFx(
					esNuevo ? 'Entrevista registrada.' : 'Entrevista actualizada.',
					NotifyType.Success
				);
				this.nuevaEntrevista();
				this.consultarEntrevistas();
			},
			error: (err: any) => {
				this.guardandoEntrevista = false;
				this.notifyFx(
					err?.error?.ErrorMessage || err?.message || 'Error al guardar la entrevista.',
					NotifyType.Error
				);
			},
		});
	}

	async eliminarEntrevista(row: ScExpedienteEntrevista): Promise<void> {
		if (!this.puedeGestionarEntrevista(row)) {
			this.notifyFx(
				'Solo puede eliminar entrevistas propias en estado Programada.',
				NotifyType.Warning
			);
			return;
		}

		const corr = Number(row?.CORR_EXPEDIENTE_ENTREVISTA ?? 0);
		const corrExpediente = this.candidatoEntrevistaSeleccionado?.CORR_EXPEDIENTE_CANDIDATO ?? 0;
		if (corr <= 0 || corrExpediente <= 0) {
			return;
		}

		const ok = await confirm(`¿Eliminar la entrevista #${corr}?`, 'Confirmar eliminación');
		if (!ok) {
			return;
		}

		this.service
			.deleteEntrevistaFromRequisicion(corrExpediente, corr)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (!response?.Result) {
						this.notifyFx(
							response?.ErrorMessage || 'No se pudo eliminar la entrevista.',
							NotifyType.Error
						);
						return;
					}
					this.notifyFx('Entrevista eliminada.', NotifyType.Success);
					if (this.entrevistaModel.CORR_EXPEDIENTE_ENTREVISTA === corr) {
						this.nuevaEntrevista();
					}
					this.consultarEntrevistas();
				},
				error: (err: any) => {
					this.notifyFx(
						err?.error?.ErrorMessage || err?.message || 'Error al eliminar la entrevista.',
						NotifyType.Error
					);
				},
			});
	}

	abrirMarcarRealizadaEntrevista(row: ScExpedienteEntrevista, e?: { event?: Event }): void {
		e?.event?.stopPropagation?.();
		if (!this.puedeGestionarEntrevista(row)) {
			this.notifyFx(
				'Solo puede confirmar reuniones de entrevistas propias en estado Programada.',
				NotifyType.Warning
			);
			return;
		}

		this.marcarRealizadaContext = row;
		this.marcarRealizadaModel = {
			RESULTADO_ENTREVISTA: row.RESULTADO_ENTREVISTA ?? '',
			RESUMEN_ENTREVISTA: row.RESUMEN_ENTREVISTA ?? '',
		};
		this.marcarRealizadaPopupVisible = true;
	}

	cerrarMarcarRealizadaEntrevista(): void {
		this.marcarRealizadaPopupVisible = false;
		this.marcarRealizadaContext = null;
		this.marcarRealizadaModel = { RESULTADO_ENTREVISTA: '', RESUMEN_ENTREVISTA: '' };
		this.guardandoMarcarRealizada = false;
	}

	onMarcarRealizadaPopupHiding(): void {
		if (this.guardandoMarcarRealizada) {
			return;
		}
		this.cerrarMarcarRealizadaEntrevista();
	}

	confirmarMarcarRealizadaEntrevista(): void {
		if (this.guardandoMarcarRealizada) {
			return;
		}

		const row = this.marcarRealizadaContext;
		const corrExpediente = Number(row?.CORR_EXPEDIENTE_CANDIDATO ?? 0);
		const corrEntrevista = Number(row?.CORR_EXPEDIENTE_ENTREVISTA ?? 0);
		if (!row || corrExpediente <= 0 || corrEntrevista <= 0) {
			return;
		}
		if (!this.puedeGestionarEntrevista(row)) {
			this.notifyFx(
				'Solo puede confirmar reuniones de entrevistas propias en estado Programada.',
				NotifyType.Warning
			);
			return;
		}

		this.guardandoMarcarRealizada = true;
		this.service
			.marcarEntrevistaRealizadaFromRequisicion({
				CORR_EXPEDIENTE_CANDIDATO: corrExpediente,
				CORR_EXPEDIENTE_ENTREVISTA: corrEntrevista,
				RESULTADO_ENTREVISTA: this.marcarRealizadaModel.RESULTADO_ENTREVISTA ?? '',
				RESUMEN_ENTREVISTA: this.marcarRealizadaModel.RESUMEN_ENTREVISTA ?? '',
			})
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.guardandoMarcarRealizada = false;
					if (!response?.Result) {
						this.notifyFx(
							response?.ErrorMessage || 'No se pudo confirmar la reunión.',
							NotifyType.Error
						);
						return;
					}

					this.notifyFx('Reunión confirmada como realizada.', NotifyType.Success);
					this.cerrarMarcarRealizadaEntrevista();
					this.consultarEntrevistas();

					if (this.entrevistaModel.CORR_EXPEDIENTE_ENTREVISTA === corrEntrevista) {
						const actualizada = response?.Data as ScExpedienteEntrevista | undefined;
						if (actualizada) {
							this.entrevistaModel = this.fillEntrevistaData(actualizada);
							this.entrevistaReadOnly = !this.puedeGestionarEntrevista(this.entrevistaModel);
							this.syncEntrevistaForm();
						} else {
							this.nuevaEntrevista();
						}
					}
				},
				error: (err: any) => {
					this.guardandoMarcarRealizada = false;
					this.notifyFx(
						err?.error?.ErrorMessage || err?.message || 'Error al confirmar la reunión.',
						NotifyType.Error
					);
				},
			});
	}

	abrirAdjuntosEntrevista(row: ScExpedienteEntrevista, e?: { event?: Event }): void {
		e?.event?.stopPropagation?.();
		const corr = Number(row?.CORR_EXPEDIENTE_ENTREVISTA ?? 0);
		if (corr <= 0) {
			return;
		}
		this.entrevistaAdjuntosContext = row;
		this.entrevistaAdjuntosPopupVisible = true;
		this.nuevoEntrevistaDocumento();
		this.consultarEntrevistaDocumentos();
	}

	cerrarAdjuntosEntrevista(): void {
		this.entrevistaAdjuntosPopupVisible = false;
		this.entrevistaAdjuntosContext = null;
		this.entrevistaDocumentos = [];
		this.entrevistaDocumentoPopupVisible = false;
		this.nuevoEntrevistaDocumento();
	}

	onAdjuntosEntrevistaHiding(): void {
		if (this.guardandoEntrevistaDocumento) {
			return;
		}
		this.cerrarAdjuntosEntrevista();
	}

	consultarEntrevistaDocumentos(): void {
		const corrExpediente =
			this.entrevistaAdjuntosContext?.CORR_EXPEDIENTE_CANDIDATO ??
			this.candidatoEntrevistaSeleccionado?.CORR_EXPEDIENTE_CANDIDATO ??
			0;
		const corrEntrevista = this.entrevistaAdjuntosContext?.CORR_EXPEDIENTE_ENTREVISTA ?? 0;
		if (corrExpediente <= 0 || corrEntrevista <= 0) {
			this.entrevistaDocumentos = [];
			return;
		}

		this.service
			.getAllEntrevistaDocumento(corrExpediente, corrEntrevista)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					this.entrevistaDocumentos = response?.Result ? response.Data ?? [] : [];
				},
				error: () => {
					this.entrevistaDocumentos = [];
				},
			});
	}

	fillEntrevistaDocumentoData(xModel?: ScExpedienteEntrevistaDocumento): ScExpedienteEntrevistaDocumento {
		if (xModel) {
			return {
				CORR_EMPRESA: xModel.CORR_EMPRESA,
				CORR_EXPEDIENTE_CANDIDATO: xModel.CORR_EXPEDIENTE_CANDIDATO,
				CORR_EXPEDIENTE_ENTREVISTA: xModel.CORR_EXPEDIENTE_ENTREVISTA,
				CORR_ENTREVISTA_DOCUMENTO: xModel.CORR_ENTREVISTA_DOCUMENTO,
				FECHA_CARGA: xModel.FECHA_CARGA,
				NOMBRE_ARCHIVO: xModel.NOMBRE_ARCHIVO,
				RUTA_ARCHIVO: xModel.RUTA_ARCHIVO ?? '',
				NOTAS: xModel.NOTAS ?? '',
			};
		}

		return {
			CORR_EMPRESA: this.model?.CORR_EMPRESA ?? 1,
			CORR_EXPEDIENTE_CANDIDATO:
				this.entrevistaAdjuntosContext?.CORR_EXPEDIENTE_CANDIDATO ??
				this.candidatoEntrevistaSeleccionado?.CORR_EXPEDIENTE_CANDIDATO ??
				0,
			CORR_EXPEDIENTE_ENTREVISTA: this.entrevistaAdjuntosContext?.CORR_EXPEDIENTE_ENTREVISTA ?? 0,
			CORR_ENTREVISTA_DOCUMENTO: 0,
			FECHA_CARGA: new Date(),
			NOMBRE_ARCHIVO: '',
			RUTA_ARCHIVO: '',
			NOTAS: '',
		};
	}

	nuevoEntrevistaDocumento(): void {
		this.entrevistaDocumentoModel = this.fillEntrevistaDocumentoData();
		this.limpiarEntrevistaDocumentoArchivo();
		this.syncEntrevistaDocumentoForm();
	}

	abrirPopupEntrevistaDocumentoNuevo(): void {
		if (!this.puedeGestionarAdjuntosEntrevista) {
			this.notifyFx(
				'Solo puede agregar adjuntos a entrevistas propias en estado Programada.',
				NotifyType.Warning
			);
			return;
		}
		this.nuevoEntrevistaDocumento();
		this.entrevistaDocumentoPopupVisible = true;
	}

	editarEntrevistaDocumento(row: ScExpedienteEntrevistaDocumento): void {
		if (!row || !this.puedeGestionarAdjuntosEntrevista) {
			return;
		}
		this.entrevistaDocumentoModel = this.fillEntrevistaDocumentoData(row);
		this.limpiarEntrevistaDocumentoArchivo();
		this.syncEntrevistaDocumentoForm();
		this.entrevistaDocumentoPopupVisible = true;
	}

	onVerEntrevistaDocumentoClick(row: ScExpedienteEntrevistaDocumento, e?: { event?: Event }): void {
		e?.event?.stopPropagation?.();
		this.verEntrevistaDocumento(row);
	}

	onEditarEntrevistaDocumentoClick(row: ScExpedienteEntrevistaDocumento, e?: { event?: Event }): void {
		e?.event?.stopPropagation?.();
		this.editarEntrevistaDocumento(row);
	}

	onEliminarEntrevistaDocumentoClick(row: ScExpedienteEntrevistaDocumento, e?: { event?: Event }): void {
		e?.event?.stopPropagation?.();
		this.eliminarEntrevistaDocumento(row);
	}

	cerrarPopupEntrevistaDocumento(): void {
		this.entrevistaDocumentoPopupVisible = false;
	}

	onEntrevistaDocumentoPopupHiding(): void {
		if (this.guardandoEntrevistaDocumento) {
			return;
		}
		this.nuevoEntrevistaDocumento();
	}

	onEntrevistaDocumentoArchivoInputChange(event: Event): void {
		const input = event.target as HTMLInputElement;
		const file = input?.files?.[0] ?? null;
		this.entrevistaDocumentoArchivo = file;
	}

	onEntrevistaDocumentoFileBoxClick(event: Event): void {
		if ((event.target as HTMLElement).closest('.documento-file-input__clear')) {
			return;
		}
		this.entrevistaDocumentoFileInput?.nativeElement?.click();
	}

	onEntrevistaDocumentoDragOver(event: DragEvent): void {
		event.preventDefault();
		this.entrevistaDocumentoArchivoDragOver = true;
	}

	onEntrevistaDocumentoDragLeave(event: DragEvent): void {
		event.preventDefault();
		this.entrevistaDocumentoArchivoDragOver = false;
	}

	onEntrevistaDocumentoDrop(event: DragEvent): void {
		event.preventDefault();
		this.entrevistaDocumentoArchivoDragOver = false;
		const file = event.dataTransfer?.files?.[0] ?? null;
		if (!file || !this.esArchivoDocumentoPermitido(file.name)) {
			this.notifyFx('Formato no permitido. Use PDF, imagen o Word.', NotifyType.Warning);
			return;
		}
		this.entrevistaDocumentoArchivo = file;
	}

	limpiarEntrevistaDocumentoArchivoSeleccionado(event: Event): void {
		event.stopPropagation();
		this.limpiarEntrevistaDocumentoArchivo();
	}

	limpiarEntrevistaDocumentoArchivo(): void {
		this.entrevistaDocumentoArchivo = null;
		this.entrevistaDocumentoArchivoDragOver = false;
		if (this.entrevistaDocumentoFileInput?.nativeElement) {
			this.entrevistaDocumentoFileInput.nativeElement.value = '';
		}
	}

	private buildEntrevistaDocumentoFormData(includeFile: boolean): FormData {
		const formData = new FormData();
		formData.append('CORR_EXPEDIENTE_CANDIDATO', String(this.entrevistaDocumentoModel.CORR_EXPEDIENTE_CANDIDATO ?? 0));
		formData.append('CORR_EXPEDIENTE_ENTREVISTA', String(this.entrevistaDocumentoModel.CORR_EXPEDIENTE_ENTREVISTA ?? 0));
		formData.append('CORR_ENTREVISTA_DOCUMENTO', String(this.entrevistaDocumentoModel.CORR_ENTREVISTA_DOCUMENTO ?? 0));
		formData.append('NOTAS', this.entrevistaDocumentoModel.NOTAS ?? '');

		if (includeFile && this.entrevistaDocumentoArchivo) {
			formData.append(
				'ARCHIVO_DOCUMENTO',
				this.entrevistaDocumentoArchivo,
				this.entrevistaDocumentoArchivo.name
			);
		}

		return formData;
	}

	guardarEntrevistaDocumento(): void {
		if (this.guardandoEntrevistaDocumento) {
			return;
		}
		if (!this.puedeGestionarAdjuntosEntrevista) {
			this.notifyFx(
				'Solo puede gestionar adjuntos de entrevistas propias en estado Programada.',
				NotifyType.Warning
			);
			return;
		}

		this.entrevistaDocumentoModel.CORR_EXPEDIENTE_CANDIDATO =
			this.entrevistaAdjuntosContext?.CORR_EXPEDIENTE_CANDIDATO ??
			this.candidatoEntrevistaSeleccionado?.CORR_EXPEDIENTE_CANDIDATO ??
			0;
		this.entrevistaDocumentoModel.CORR_EXPEDIENTE_ENTREVISTA =
			this.entrevistaAdjuntosContext?.CORR_EXPEDIENTE_ENTREVISTA ?? 0;

		const esNuevo = (this.entrevistaDocumentoModel.CORR_ENTREVISTA_DOCUMENTO ?? 0) <= 0;
		const tieneArchivoNuevo = !!this.entrevistaDocumentoArchivo;

		if (
			!this.service.esValidoEntrevistaDocumento(
				this.entrevistaDocumentoModel,
				esNuevo,
				tieneArchivoNuevo,
				this.notifyFx.bind(this)
			)
		) {
			return;
		}

		this.guardandoEntrevistaDocumento = true;
		const corrExpediente = this.entrevistaDocumentoModel.CORR_EXPEDIENTE_CANDIDATO;
		const corrEntrevista = this.entrevistaDocumentoModel.CORR_EXPEDIENTE_ENTREVISTA;
		const corrDocumento = this.entrevistaDocumentoModel.CORR_ENTREVISTA_DOCUMENTO ?? 0;

		const req = esNuevo
			? this.service.postEntrevistaDocumento(this.buildEntrevistaDocumentoFormData(true))
			: tieneArchivoNuevo
				? this.service.putEntrevistaDocumento(
						this.buildEntrevistaDocumentoFormData(true),
						corrExpediente,
						corrEntrevista,
						corrDocumento
					)
				: this.service.updateEntrevistaDocumento({ ...this.entrevistaDocumentoModel });

		req.pipe(take(1)).subscribe({
			next: (response: any) => {
				this.guardandoEntrevistaDocumento = false;
				if (!response?.Result) {
					this.notifyFx(response?.ErrorMessage || 'No se pudo guardar el adjunto.', NotifyType.Error);
					return;
				}
				this.notifyFx(esNuevo ? 'Adjunto registrado.' : 'Adjunto actualizado.', NotifyType.Success);
				this.entrevistaDocumentoPopupVisible = false;
				this.nuevoEntrevistaDocumento();
				this.consultarEntrevistaDocumentos();
			},
			error: (err: any) => {
				this.guardandoEntrevistaDocumento = false;
				this.notifyFx(err?.error?.ErrorMessage || err?.message || 'Error al guardar el adjunto.', NotifyType.Error);
			},
		});
	}

	async eliminarEntrevistaDocumento(row: ScExpedienteEntrevistaDocumento): Promise<void> {
		if (!this.puedeGestionarAdjuntosEntrevista) {
			this.notifyFx(
				'Solo puede eliminar adjuntos de entrevistas propias en estado Programada.',
				NotifyType.Warning
			);
			return;
		}

		const corr = Number(row?.CORR_ENTREVISTA_DOCUMENTO ?? 0);
		const corrExpediente = Number(row?.CORR_EXPEDIENTE_CANDIDATO ?? 0);
		const corrEntrevista = Number(row?.CORR_EXPEDIENTE_ENTREVISTA ?? 0);
		if (corr <= 0 || corrExpediente <= 0 || corrEntrevista <= 0) {
			return;
		}

		const ok = await confirm(`¿Eliminar el adjunto #${corr}?`, 'Confirmar eliminación');
		if (!ok) {
			return;
		}

		this.service
			.deleteEntrevistaDocumento(corrExpediente, corrEntrevista, corr)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (!response?.Result) {
						this.notifyFx(response?.ErrorMessage || 'No se pudo eliminar el adjunto.', NotifyType.Error);
						return;
					}
					this.notifyFx('Adjunto eliminado.', NotifyType.Success);
					if (this.entrevistaDocumentoModel.CORR_ENTREVISTA_DOCUMENTO === corr) {
						this.nuevoEntrevistaDocumento();
					}
					this.consultarEntrevistaDocumentos();
				},
				error: (err: any) => {
					this.notifyFx(err?.error?.ErrorMessage || err?.message || 'Error al eliminar el adjunto.', NotifyType.Error);
				},
			});
	}

	verEntrevistaDocumento(row: ScExpedienteEntrevistaDocumento): void {
		const corrExpediente = Number(row?.CORR_EXPEDIENTE_CANDIDATO ?? 0);
		const corrEntrevista = Number(row?.CORR_EXPEDIENTE_ENTREVISTA ?? 0);
		const corrDocumento = Number(row?.CORR_ENTREVISTA_DOCUMENTO ?? 0);
		const nombreArchivo = row?.NOMBRE_ARCHIVO ?? '';

		if (corrExpediente <= 0 || corrEntrevista <= 0 || corrDocumento <= 0 || !nombreArchivo) {
			return;
		}

		this.service
			.getEntrevistaDocumentoBlob({
				CORR_EXPEDIENTE_CANDIDATO: corrExpediente,
				CORR_EXPEDIENTE_ENTREVISTA: corrEntrevista,
				CORR_ENTREVISTA_DOCUMENTO: corrDocumento,
				NOMBRE_ARCHIVO: nombreArchivo,
			})
			.pipe(take(1))
			.subscribe({
				next: (blob) => {
					if (!blob || blob.size <= 0) {
						this.notifyFx('Error al generar el documento.', NotifyType.Error);
						return;
					}

					const ext = (nombreArchivo.split('.').pop() || '').toLowerCase();
					const objectUrl = window.URL.createObjectURL(blob);

					if (ext === 'pdf' || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) {
						this.revokeDocumentoPreview();
						this.documentoPreviewObjectUrl = objectUrl;
						this.documentoPreviewEsImagen = ext !== 'pdf';
						this.PDF = this.sanitizer.bypassSecurityTrustResourceUrl(objectUrl);
						this.popupVisiblePdf = true;
						return;
					}

					window.open(objectUrl, '_blank');
					setTimeout(() => window.URL.revokeObjectURL(objectUrl), 60000);
				},
				error: (err: any) => {
					this.notifyFx(
						err?.error?.ErrorMessage || err?.message || 'Error al visualizar el adjunto.',
						NotifyType.Error
					);
				},
			});
	}

	cerrarDocumentoPreview(): void {
		this.popupVisiblePdf = false;
		this.documentoPreviewEsImagen = false;
		this.revokeDocumentoPreview();
	}

	private revokeDocumentoPreview(): void {
		if (this.documentoPreviewObjectUrl) {
			window.URL.revokeObjectURL(this.documentoPreviewObjectUrl);
			this.documentoPreviewObjectUrl = null;
		}
	}

	private esArchivoDocumentoPermitido(nombre: string): boolean {
		const ext = (nombre.split('.').pop() ?? '').toLowerCase();
		return ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'gif', 'doc', 'docx'].includes(ext);
	}

	private formatFileSize(bytes: number): string {
		if (!Number.isFinite(bytes) || bytes <= 0) {
			return '0 B';
		}
		const units = ['B', 'KB', 'MB', 'GB'];
		let size = bytes;
		let unitIndex = 0;
		while (size >= 1024 && unitIndex < units.length - 1) {
			size /= 1024;
			unitIndex += 1;
		}
		const precision = size >= 10 || unitIndex === 0 ? 0 : 1;
		return `${size.toFixed(precision)} ${units[unitIndex]}`;
	}

	private truncarNombreArchivo(nombre: string, max = 100): string {
		const texto = (nombre ?? '').trim();
		if (texto.length <= max) {
			return texto;
		}
		const ext = texto.includes('.') ? texto.slice(texto.lastIndexOf('.')) : '';
		const baseMax = Math.max(8, max - ext.length - 1);
		return `${texto.slice(0, baseMax)}…${ext}`;
	}

	private syncEntrevistaDocumentoForm(): void {
		setTimeout(() =>
			this.entrevistaDocumentoForm?.instance?.option('formData', this.entrevistaDocumentoModel)
		);
	}

	private syncEntrevistaForm(): void {
		setTimeout(() => this.entrevistaForm?.instance?.option('formData', this.entrevistaModel));
	}

	//#endregion

}
