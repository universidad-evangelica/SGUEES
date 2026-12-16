import { DateTime } from 'luxon';
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { take } from 'rxjs/internal/operators/take';
import { environment } from 'src/environments/environment';

import { CBaseComponent } from 'src/app/FxAPI/CBaseComponent.component';
import { NotifyType } from 'src/app/shared/models/NotifyType';
import { UpdateType } from 'src/app/shared/models/UpdateType.enum';
import { AppInfoService } from 'src/app/shared/services/app-info.service';
import { ComDocumento } from './models/com-documento';
import { ComDocumentoService } from './com-documento.service';
import { IParam } from 'src/app/FxAPI/IParam';
import { custom } from 'devextreme/ui/dialog';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { ComDocumentoCr } from './models/com-documento-cr';
import { ComDocumentoAnularCr } from './models/com-documento-anular-cr';
import { DteEsquemaService } from './dte-esquema.service';

@Component({
  standalone: false,
	selector: 'app-com-documento',
	templateUrl: './com-documento.component.html',
	styleUrls: ['./com-documento.component.scss'],
})

export class ComDocumentoComponent extends CBaseComponent implements OnInit {
  @ViewChild('fileInput') fileInput!: ElementRef
  @ViewChild('fileInput') fileInputPDF!: ElementRef

  //#region <Declarando Variales>
  mCORR_TIPO_DOC: any;
  mCORR_TIENDA: any;
  mCORR_PROVEEDOR: any;
  mCORR_CONDICION_PAGO: any;
  mESTADO_DOCUMENTO: any;
  mCORR_TIPO_GASTO: any;
  mCORR_TIPO_PAGO: any;
  mCORR_MOVIMIENTO: any;
  mCORR_MONEDA: any;
  mESTADO_ADMINISTRATIVO: any;
  mCORR_TIPO_INVALIDACION: any;
  mCORR_DOCUMENTO_REEMPLAZA: any;
  mCORR_TIPO_OPERACION: any;
  mCORR_TIPO_GASTO_ISR: any;
  readOnly = false;
  mCOM_DOCUMENTO_TOTAL: any;
  ES_ELECTRONICO = false;
  btnAplicar = '';
  btnProvisionar = '';
  private provisionConsultada = false;
  btnGenerarCR = '';
  btnAnularCR = '';
  popupVisibleJson = false;
  mCOM_JSON: any;
  mCOM_JSON_SELECCIONADO: any;
  focusedRubroGravado = 0;
  vData: any;
  btnDocumentosElectronicos = '';
  mMES_PERIODO: any;
  vFECHA_INICIAL: any;
	vFECHA_FINAL: any;
  popupVisiblePdf=false;
  PDF!: SafeUrl;
  btnVistaPrevia = '';
  mCOM_DOCUMENTO_DETA_DOC: any;
  mCOM_DOCUMENTO_DETA_DOC_DISPONIBLES: any;
  mCOM_DOCUMENTO_RETENCION: any;
  popupVisibleDetaDoc=false;
  popupVisibleCR=false;
  popupVisibleAnularCR=false;
  vFECHA_INICIAL_MODAL: any;
  vFECHA_FINAL_MODAL: any;
  TabComproRete = true;
  TabTotales = true;
  IndexTab = 0;
  mDocumentoCR: ComDocumentoCr = {
  CORR_EMPRESA: 0,
  ANIO_PERIODO: 0,
  MES_PERIODO: 0,
  CORR_DOCUMENTO: 0,
  DESCRIPCION_DOCUMENTO: '',
  ES_NACIONAL: false,
  ES_EXTRANJERO: false
  };
  mDocumentoAnularCR: ComDocumentoAnularCr = {
  CORR_EMPRESA: 0,
  ANIO_PERIODO: 0,
  MES_PERIODO: 0,
  CORR_DOCUMENTO: 0,
  MOTIVO_ANULACION: ''
  };

  mostrarDetaDoc = false;
  tituloGridDetaDoc = '';
  provision: any = null;
  contabilidades: any[] = [];
  puedeEditarConta = false;
  mensajeProvision = '';
  nombrePartidaProvision = '';
  cantidadDocumentosProvision = 0;
  pagos: any[] = [];
  mensajePagos = '';
  mCUENTA_CONTABLE: any[] = [];
  mCORR_CENTRO_COSTO: any[] = [];
  cuentaLookupColumns = [
    { dataField: 'CUENTA_CONTABLE', caption: 'Cuenta', width: 140 },
    { dataField: 'NOMBRE_CUENTA', caption: 'Nombre', width: 280 },
  ];
  centroLookupColumns = [
    { dataField: 'CODIGO_CENTRO_COSTO', caption: 'Código', width: 100 },
    { dataField: 'NOMBRE_CENTRO', caption: 'Nombre centro', width: 280 },
  ];
  proveedorLookupColumns = [
    { dataField: 'CODIGO_PROVEEDOR', caption: 'Código', width: 120 },
    { dataField: 'NUMERO_NIT', caption: 'NIT', width: 150 },
    { dataField: 'NOMBRE_PROVEEDOR', caption: 'Nombre', width: 360 },
  ];
  posicionCarga: any = { my: 'center', at: 'center', of: window };
  private totalesPreviewToken = 0;
  private montosJsonBase: { gravadoIncluido: number; gravadoSinIva: number; exento: number; noSujeto: number } | null = null;
  private montosJsonParaGuardar: { corrGravado: number; montoGravado: number; corrExento: number; exento: number; corrNoSujeto: number; noSujeto: number } | null = null;
  popupActividadProveedor = false;
  actividadProveedorSeleccionada = 0;
  emisorProveedorPendiente: any = null;
  resumenDteActual: any = null;
  mACTIVIDAD_ECONOMICA: any[] = [];
  actividadLookupColumns = [
    { dataField: 'CODIGO_ACTIVIDAD_ECONOMICA', caption: 'Código', width: 90 },
    { dataField: 'NOMBRE_ACTIVIDAD_ECONOMICA', caption: 'Actividad', width: 320 },
  ];
  tipoGastoLookupColumns = [
    { dataField: 'NOMBRE_TIPO_GASTO', caption: 'Tipo de gasto', width: 280 },
    { dataField: 'CUENTA_CONTABLE', caption: 'Cuenta', width: 140 },
    { dataField: 'NOMBRE_CUENTA', caption: 'Nombre', width: 260 },
  ];
  tipoGastoJson = 0;
  tarjetaDte: any = null;
  // #endregion
	constructor(
		public override appInfoService: AppInfoService,
		public override router: ActivatedRoute,
		private service: ComDocumentoService,
    private sanitization: DomSanitizer,
    private dteEsquema: DteEsquemaService,
	) {
		super(appInfoService, router);
		this.columns = this.service.getColumns();
		this.summary = this.service.getSummary();
		this.items = this.service.getItems();
    this.selectedLookUpCORR_PROVEEDOR = this.selectedLookUpCORR_PROVEEDOR.bind(this);
    this.selectedLookUpCORR_CONDICION_PAGO = this.selectedLookUpCORR_CONDICION_PAGO.bind(this);
    this.customizeItem = this.customizeItem.bind(this);
    this.DIAS_CREDITOValueChanged = this.DIAS_CREDITOValueChanged.bind(this);
    this.FECHA_DOCUMENTOValueChanged = this.FECHA_DOCUMENTOValueChanged.bind(this);
    this.enlazarCalculoVencimiento();
    this.gDataComDocumentoTotalRowUpdated = this.gDataComDocumentoTotalRowUpdated.bind(this);
    this.selectedLookUpCORR_TIPO_DOC = this.selectedLookUpCORR_TIPO_DOC.bind(this);
    this.selectedLookUpCORR_TIPO_GASTO = this.selectedLookUpCORR_TIPO_GASTO.bind(this);
    this.guardarDocPopup = this.guardarDocPopup.bind(this);
    this.hideDocPopup = this.hideDocPopup.bind(this);
    this.guardarDetaDocPopup = this.guardarDetaDocPopup.bind(this);
    this.hideDetaDocPopup = this.hideDetaDocPopup.bind(this);
    this.OnValueChangeFECHA_INICIAL_MODAL = this.OnValueChangeFECHA_INICIAL_MODAL.bind(this);
    this.OnValueChangeFECHA_FINAL_MODAL = this.OnValueChangeFECHA_FINAL_MODAL.bind(this);
    this.selectTodos = this.selectTodos.bind(this);
    this.selectNinguno = this.selectNinguno.bind(this);
    this.consultarCOM_DOCUMENTO_DETA_DOC_DISPONIBLES = this.consultarCOM_DOCUMENTO_DETA_DOC_DISPONIBLES.bind(this);
    this.selectedLookUpCUENTA_CONTABLE = this.selectedLookUpCUENTA_CONTABLE.bind(this);
    this.cuentaContaSetCellValue = this.cuentaContaSetCellValue.bind(this);
    this.selectedLookUpCORR_CENTRO_COSTO = this.selectedLookUpCORR_CENTRO_COSTO.bind(this);
    this.contaRowUpdating = this.contaRowUpdating.bind(this);
	}


	//#region <Inicializando Opciones>
	ngOnInit(): void {
		this.inicializaOpciones();
		this.llenaComboBox();
		this.consultar();
	}

	inicializaOpciones() {
    this.vFECHA_INICIAL = this.appInfoService.dateAdd(this.appInfoService.getDate(), 'day', -30);
		this.vFECHA_FINAL = this.appInfoService.getDate();
  }
	// #endregion

	//#region <Manejo de Combos>
	llenaComboBox() {
		this.getCORR_TIPO_DOC();
		this.getCORR_PROVEEDOR_COMPRAS();
		this.getCORR_CONDICION_PAGO();
		this.getESTADO_DOCUMENTO();
		this.getCORR_TIPO_GASTO();
		this.getESTADO_ADMINISTRATIVO();
    this.getMES_PERIDO();
    this.getCUENTA_CONTABLE();
    this.getCORR_CENTRO_COSTO();
	}

	getCORR_TIPO_DOC() {
    let xWhere: IParam[] = [{ Parameter: 'USAR_COMPRAS', Value: true }];
		this.appInfoService
			.getLookUp('COM_DOCUMENTO', 'GEN_TIPO_DOCUMENTO', 'GetCORR_TIPO_DOC', xWhere, environment.UrlGENERALAPI)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.mCORR_TIPO_DOC = response.Data;
					}
				},
				error: (error: any) => {
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}
	getCORR_PROVEEDOR() {
		this.appInfoService
			.getLookUp('COM_DOCUMENTO', 'GEN_PROVEEDOR', 'GetCORR_PROVEEDOR', undefined, environment.UrlGENERALAPI)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.mCORR_PROVEEDOR = response.Data;
					}
				},
				error: (error: any) => {
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

  	getCORR_PROVEEDOR_COMPRAS() {
		this.appInfoService
			.getLookUp('COM_DOCUMENTO', 'GEN_PROVEEDOR', 'GetCORR_PROVEEDOR', undefined, environment.UrlGENERALAPI)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.mCORR_PROVEEDOR = response.Data;
					}
				},
				error: (error: any) => {
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	getCORR_CONDICION_PAGO() {
		this.appInfoService
			.getLookUp('COM_DOCUMENTO', 'COM_CONDICION_PAGO', 'GetCORR_CONDICION_PAGO', undefined, environment.UrlCOMPRASAPI)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.mCORR_CONDICION_PAGO = response.Data;
					}
				},
				error: (error: any) => {
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}
	getESTADO_DOCUMENTO() {
		this.appInfoService
			.getLookUp('COM_DOCUMENTO', 'COM_LISTA', 'GetESTADO_DOCUMENTO', undefined, environment.UrlCOMPRASAPI)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.mESTADO_DOCUMENTO = response.Data;
					}
				},
				error: (error: any) => {
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}
	getCORR_TIPO_GASTO() {
		this.appInfoService
			.getLookUp('COM_DOCUMENTO', 'GEN_TIPO_GASTO', 'GetCORR_TIPO_GASTO', undefined, environment.UrlGENERALAPI)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.mCORR_TIPO_GASTO = response.Data;
					}
				},
				error: (error: any) => {
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}
	getESTADO_ADMINISTRATIVO() {
		this.appInfoService
			.getLookUp('COM_DOCUMENTO', 'COM_LISTA', 'GetESTADO_ADMINISTRATIVO', undefined, environment.UrlCOMPRASAPI)
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.mESTADO_ADMINISTRATIVO = response.Data;
					}
				},
				error: (error: any) => {
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}
  getMES_PERIDO() {
      this.appInfoService
        .getLookUp('COM_DOCUMENTO', 'GEN_LISTA', 'GetMES', undefined, environment.UrlGENERALAPI)
        .pipe(take(1))
        .subscribe({
          next: (response: any) => {
            if (response.Result) {
              this.mMES_PERIODO = response.Data;
            }
          },
          error: (error: any) => {
            this.notifyFx(error, NotifyType.Error);
          },
        });
    }

  getCUENTA_CONTABLE() {
    this.appInfoService
      .getLookUp('COM_DOCUMENTO', 'CON_CATALOGO_CUENTA', 'GetCUENTA_CONTABLE', undefined, environment.UrlCONTAAPI)
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (response.Result) {
            this.mCUENTA_CONTABLE = response.Data || [];
          }
        },
        error: (error: any) => this.notifyFx(error, NotifyType.Error),
      });
  }

  getCORR_CENTRO_COSTO() {
    this.appInfoService
      .getLookUp('COM_DOCUMENTO', 'CON_CENTRO_COSTO', 'GetCORR_CENTRO_COSTO', undefined, environment.UrlCONTAAPI)
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (response.Result) {
            this.mCORR_CENTRO_COSTO = response.Data || [];
          }
        },
        error: (error: any) => this.notifyFx(error, NotifyType.Error),
      });
  }

  selectedLookUpCUENTA_CONTABLE(vRow: any): any {
    return vRow[0].CUENTA_CONTABLE;
  }

  cuentaContaSetCellValue(newData: any, value: any): void {
    newData.CUENTA_CONTABLE = value;
    const cuenta = (this.mCUENTA_CONTABLE || []).find((item: any) => item.CUENTA_CONTABLE === value);
    newData.NOMBRE_CUENTA = cuenta?.NOMBRE_CUENTA || '';
  }

  selectedLookUpCORR_CENTRO_COSTO(vRow: any): any {
    return vRow[0].CORR_CENTRO_COSTO;
  }
	//#endregion

	//#region <Metodos Mtto>
	fillParam(xANIO_PERIODO?: number, xMES_PERIDO?: number, xCORR_DOCUMENTO?: number): any {
		if (xCORR_DOCUMENTO == undefined) {
      xANIO_PERIODO = this.appInfoService.toYear(new Date());
      xMES_PERIDO = this.appInfoService.toMonth(new Date());
			xCORR_DOCUMENTO = 0;
		}
		return {
      ANIO_PERIODO: xANIO_PERIODO,
			MES_PERIODO: xMES_PERIDO,
			CORR_DOCUMENTO: xCORR_DOCUMENTO,
      FECHA_INICIAL: this.vFECHA_INICIAL.toISOString(),
			FECHA_FINAL: this.vFECHA_FINAL.toISOString(),
		};
	}

	override fillData(xModel?: ComDocumento): ComDocumento {
		if (xModel !== undefined) {
			return {
				CORR_EMPRESA: xModel.CORR_EMPRESA,
				ANIO_PERIODO: xModel.ANIO_PERIODO,
				MES_PERIODO: xModel.MES_PERIODO,
				CORR_TIPO_DOC: xModel.CORR_TIPO_DOC,
				NOMBRE_TIPO_DOC: xModel.NOMBRE_TIPO_DOC,
				NOMBRE_CORTO_TIPO_DOC: xModel.NOMBRE_CORTO_TIPO_DOC,
				CLASE_DOCUMENTO: xModel.CLASE_DOCUMENTO,
				SUMA_RESTA: xModel.SUMA_RESTA,
				CORR_DOCUMENTO: xModel.CORR_DOCUMENTO,
        NUMERO_DOCUMENTO_CORR: xModel.NUMERO_DOCUMENTO_CORR,
				NUMERO_DOCUMENTO: xModel.NUMERO_DOCUMENTO,
				FECHA_DOCUMENTO: xModel.FECHA_DOCUMENTO,
				FECHA_VENCIMIENTO: xModel.FECHA_VENCIMIENTO,
				CORR_TIENDA: xModel.CORR_TIENDA,
				CORR_PROVEEDOR: xModel.CORR_PROVEEDOR,
				NOMBRE_PROVEEDOR: xModel.NOMBRE_PROVEEDOR,
				DESCRIPCION_PARTIDA: xModel.DESCRIPCION_PARTIDA,
				CORR_CONDICION_PAGO: xModel.CORR_CONDICION_PAGO,
				NOMBRE_CONDICION_PAGO: xModel.NOMBRE_CONDICION_PAGO,
				DIAS_CREDITO: xModel.DIAS_CREDITO,
				ESTADO_DOCUMENTO: xModel.ESTADO_DOCUMENTO,
				NOMBRE_ESTADO_DOCUMENTO: xModel.NOMBRE_ESTADO_DOCUMENTO,
				ESTA_CONTABILIZADO: xModel.ESTA_CONTABILIZADO,
				TOTAL_DOCUMENTO: xModel.TOTAL_DOCUMENTO,
				TOTAL_NETO: xModel.TOTAL_NETO,
				SALDO_DOCUMENTO: xModel.SALDO_DOCUMENTO,
				CORR_TIPO_GASTO: xModel.CORR_TIPO_GASTO,
				NOMBRE_TIPO_GASTO: xModel.NOMBRE_TIPO_GASTO,
				CANTIDAD: xModel.CANTIDAD,
				USUARIO_CREA: xModel.USUARIO_CREA,
				FECHA_CREA: xModel.FECHA_CREA,
				ESTACION_CREA: xModel.ESTACION_CREA,
				USUARIO_ACTU: xModel.USUARIO_ACTU,
				FECHA_ACTU: xModel.FECHA_ACTU,
				ESTACION_ACTU: xModel.ESTACION_ACTU,
				CORR_MOVIMIENTO: xModel.CORR_MOVIMIENTO,
				CORR_MONEDA: xModel.CORR_MONEDA,
				FACTOR_CAMBIO: xModel.FACTOR_CAMBIO,
				OPERADOR: xModel.OPERADOR,
				SERIE: xModel.SERIE,
				NUMERO_UNICO: xModel.NUMERO_UNICO,
				ESTADO_ADMINISTRATIVO: xModel.ESTADO_ADMINISTRATIVO,
				NOMBRE_ESTADO_ADMINISTRATIVO: xModel.NOMBRE_ESTADO_ADMINISTRATIVO,
				CODIGO_GENERACION: xModel.CODIGO_GENERACION,
				NUMERO_CONTROL: xModel.NUMERO_CONTROL,
				SELLO_RECEPCION: xModel.SELLO_RECEPCION,
        ANIO_PERIODO_IVA: xModel.ANIO_PERIODO_IVA,
        MES_PERIODO_IVA: xModel.MES_PERIODO_IVA,
			};
		} else {
			return {
				CORR_EMPRESA: 1,
				ANIO_PERIODO: this.appInfoService.toYear(new Date()),
				MES_PERIODO: this.appInfoService.toMonth(new Date()),
				CORR_TIPO_DOC: 0,
				NOMBRE_TIPO_DOC: '',
				NOMBRE_CORTO_TIPO_DOC: '',
				CLASE_DOCUMENTO: '',
				SUMA_RESTA: 0,
				CORR_DOCUMENTO: 0,
        NUMERO_DOCUMENTO_CORR: '',
				NUMERO_DOCUMENTO: '',
				FECHA_DOCUMENTO: new Date(),
				FECHA_VENCIMIENTO: new Date(),
				CORR_TIENDA: 1,
				CORR_PROVEEDOR: 0,
				NOMBRE_PROVEEDOR: '',
				DESCRIPCION_PARTIDA: '',
				CORR_CONDICION_PAGO: 0,
				NOMBRE_CONDICION_PAGO: '',
				DIAS_CREDITO: 0,
				ESTADO_DOCUMENTO: 'DI',
				NOMBRE_ESTADO_DOCUMENTO: '',
				ESTA_CONTABILIZADO: false,
				TOTAL_DOCUMENTO: 0,
				TOTAL_NETO: 0,
				SALDO_DOCUMENTO: 0,
				CORR_TIPO_GASTO: 0,
				NOMBRE_TIPO_GASTO: '',
				CANTIDAD: 0,
				USUARIO_CREA: '',
				FECHA_CREA: new Date(),
				ESTACION_CREA: '',
				USUARIO_ACTU: '',
				FECHA_ACTU: new Date(),
				ESTACION_ACTU: '',
				CORR_MOVIMIENTO: 0,
				CORR_MONEDA: 1,
				FACTOR_CAMBIO: 1,
				OPERADOR: '*',
				SERIE: '',
				NUMERO_UNICO: 0,
				ESTADO_ADMINISTRATIVO: '',
				NOMBRE_ESTADO_ADMINISTRATIVO: '',
				CODIGO_GENERACION: '',
				NUMERO_CONTROL: '',
				SELLO_RECEPCION: '',
        ANIO_PERIODO_IVA: this.appInfoService.toYear(new Date()),
				MES_PERIODO_IVA: this.appInfoService.toMonth(new Date()),
			};
		}
	}

  override nuevo(): void {
    this.montosJsonBase = null;
    this.montosJsonParaGuardar = null;
    this.resumenDteActual = null;
    super.nuevo();
    this.consultarCOM_DOCUMENTO_TOTAL();
    this.consultarCOM_DOCUMENTO_DETA_DOC();
    this.consultarCOM_DOCUMENTO_CR();
    this.limpiarProvision();
    this.limpiarPagos();
    this.refrescarBotones();
    this.btnDocumentosElectronicos = 'Doc. Electrónicos';
  }

  override editarClick(e: any): void {
    this.montosJsonBase = null;
    this.montosJsonParaGuardar = null;
    this.resumenDteActual = null;
    this.model=e.row.data;
    super.editarClick(e);
    this.consultarCOM_DOCUMENTO_TOTAL();
    this.consultarCOM_DOCUMENTO_DETA_DOC();
    this.consultarCOM_DOCUMENTO_CR();
    this.consultarProvision();
    this.consultarPagos();
    this.refrescarBotones();
    if (this.model.ESTADO_DOCUMENTO != 'DI' && this.model.ESTADO_DOCUMENTO != 'SO') {
			setTimeout(() => {
				this.bloquear();
			});
		}
    if (this.model.CODIGO_GENERACION !== '')
    {
      this.btnVistaPrevia = 'Vista Legible';
    }
  }

  override rowDblClick(e: any): void {
    super.rowDblClick(e);
    this.consultarCOM_DOCUMENTO_TOTAL();
    this.consultarCOM_DOCUMENTO_DETA_DOC();
    this.consultarCOM_DOCUMENTO_CR();
    this.consultarProvision();
    this.consultarPagos();
    this.refrescarBotones();
    if (this.model.ESTADO_DOCUMENTO != 'DI' && this.model.ESTADO_DOCUMENTO != 'SO') {
			setTimeout(() => {
				this.bloquear();
			});
		}
    if (this.model.CODIGO_GENERACION !== '') {
      this.btnVistaPrevia = 'Vista Legible';
    }
  }
  override getPermiteEditar(e: any): boolean {
    if (this.permiteEdit && (e.row.data.ESTADO_DOCUMENTO === 'DI' || e.row.data.ESTADO_DOCUMENTO === 'SO' )) {
			return true;
		}
		return false;
  }

  override getPermiteDele(e: any): boolean {
    if (this.permiteDele && (e.row.data.ESTADO_DOCUMENTO === 'DI' || e.row.data.ESTADO_DOCUMENTO === 'SO' )) {
      return true;
    }
    return false;
  }

	consultar() {
		this.service
			.getAll(this.fillParam())
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.models = response.Data;
					}
				},
				error: (error: any) => {
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	private sincronizarFilaGuardada(data: any): void {
		if (!data) {
			return;
		}
		this.model = data;
		this.modelUpdate = { ...data };
		if (!Array.isArray(this.models)) {
			this.models = [data];
			return;
		}
		const vIndex = this.models.findIndex((item: any) => item?.ANIO_PERIODO === data.ANIO_PERIODO &&
			item?.MES_PERIODO === data.MES_PERIODO &&
			item?.CORR_DOCUMENTO === data.CORR_DOCUMENTO);
		if (vIndex >= 0) {
			this.models[vIndex] = data;
		} else {
			this.models.push(data);
		}
	}

	guardar(xTieneDetalle?: Function, data?: any): void {
		if (!this.service.esValido(this.model, this.notifyFx)) {
			return;
		}

		this.loadingVisible = true;
		if (this.banderaMtto === UpdateType.Add) {
			this.service
				.insert(this.model)
				.pipe(take(1))
				.subscribe({
					next: (response: any) => {
						if (response.Result && response.ErrorCode === 0 && response.Data) {
							this.sincronizarFilaGuardada(response.Data);
              this.persistirMontosJson(response.Data, () => {
                if (xTieneDetalle) {
                  this.AsignaStatus(UpdateType.Update);
                  data.CORR_DOCUMENTO = response.Data.CORR_DOCUMENTO;
                  xTieneDetalle(data);
                } else {
                  this.AsignaStatus(UpdateType.Update);
                  this.notifyFx('Registro creado con exito!', NotifyType.Success);
                  this.refrescarBotones();
                  this.consultarCOM_DOCUMENTO_TOTAL();
                  this.consultarCOM_DOCUMENTO_DETA_DOC();
                  this.consultarCOM_DOCUMENTO_CR();
                }
                this.loadingVisible = false;
              });
						} else if (response.Result && response.ErrorCode === 0) {
							this.notifyFx('El documento se guardó, pero no se pudo volver a cargar.', NotifyType.Error);
							xTieneDetalle?.(null);
              this.loadingVisible = false;
						} else {
							this.notifyFx(response.ErrorMessage, NotifyType.Error);
							xTieneDetalle?.(null);
              this.loadingVisible = false;
						}
					},
					error: (error: any) => {
						this.notifyFx(error, NotifyType.Error);
						this.loadingVisible = false;
						xTieneDetalle?.(null);
					},
				});
		} else if (this.banderaMtto === UpdateType.Update) {
			this.service
				.update(this.model)
				.pipe(take(1))
				.subscribe({
					next: (response: any) => {
						if (response.Result && response.ErrorCode === 0 && response.Data) {
							this.sincronizarFilaGuardada(response.Data);
							this.AsignaStatus(UpdateType.Update);
							this.notifyFx('Registro modificado con exito!', NotifyType.Success);
              this.refrescarBotones();
              this.consultarCOM_DOCUMENTO_TOTAL();
              this.consultarCOM_DOCUMENTO_DETA_DOC();
              this.consultarCOM_DOCUMENTO_CR();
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
    this.btnDocumentosElectronicos = '';
    this.btnVistaPrevia = '';
	}

  guardarSinSalir(): void {
		if (!this.service.esValido(this.model, this.notifyFx)) {
			return;
		}

		this.loadingVisible = true;
		if (this.banderaMtto === UpdateType.Add) {
			this.service
				.insert(this.model)
				.pipe(take(1))
				.subscribe({
					next: (response: any) => {
						if (response.Result && response.ErrorCode === 0 && response.Data) {
              this.sincronizarFilaGuardada(response.Data);
              this.AsignaStatus(UpdateType.Update);
              this.persistirMontosJson(response.Data, () => {
                this.consultarCOM_DOCUMENTO_TOTAL();
                this.loadingVisible = false;
              });
						} else {
							this.notifyFx(response.ErrorMessage, NotifyType.Error);
              this.loadingVisible = false;
						}
					},
					error: (error: any) => {
						this.notifyFx(error, NotifyType.Error);
						this.loadingVisible = false;
					},
				});
		}
	}
  guardarSinSalirDetaDoc(): void {
		if (!this.service.esValido(this.model, this.notifyFx)) {
			return;
		}

		this.loadingVisible = true;
		if (this.banderaMtto === UpdateType.Add) {
			this.service
				.insert(this.model)
				.pipe(take(1))
				.subscribe({
					next: (response: any) => {
						if (response.Result && response.ErrorCode === 0 && response.Data) {
              this.sincronizarFilaGuardada(response.Data);
              this.AsignaStatus(UpdateType.Update);
              this.consultarCOM_DOCUMENTO_DETA_DOC_DISPONIBLES();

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
		}else if (this.banderaMtto === UpdateType.Update) {
      this.service
				.update(this.model)
				.pipe(take(1))
				.subscribe({
					next: (response: any) => {
						if (response.Result && response.ErrorCode === 0 && response.Data) {
              this.sincronizarFilaGuardada(response.Data);
              this.consultarCOM_DOCUMENTO_DETA_DOC_DISPONIBLES();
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
  refrescarBotones()
  {
    if (this.banderaMtto !== UpdateType.Browse)
      {
        if (this.model.ESTADO_DOCUMENTO == 'DI') {
          this.btnAplicar = 'Aplicar';
          this.btnProvisionar = this.provisionConsultada && !this.documentoTieneProvision() ? 'Provisionar' : '';
        } else {
          this.btnAplicar = '';
          this.btnProvisionar = '';
        }
        if (this.model.ESTADO_DOCUMENTO == 'AP') {
          this.btnGenerarCR = 'Generar CR';
          this.btnAnularCR = 'Anular CR';
        } else {
          this.btnGenerarCR = '';
          this.btnAnularCR = '';
        }
      } else {
        this.btnAplicar = '';
        this.btnProvisionar = '';
        this.btnDocumentosElectronicos = '';
        this.btnVistaPrevia = '';
        this.btnGenerarCR = '';
        this.btnAnularCR = '';
      }

  }
	override cancelar(): void {
		const cancelRow = () => {
			this.AsignaStatus(UpdateType.Browse);
			this.getPermisos(this.appInfoService.getPermiso(this.urlOpcion));
      this.refrescarBotones();
		};
		if (this.banderaMtto === UpdateType.Add || this.banderaMtto === UpdateType.Update) {
			this.confirmaCancelar(() => {
				this.model = this.modelUpdate;
				const vIndex = this.models.findIndex((item: any) => item.ANIO_PERIODO === this.modelUpdate.ANIO_PERIODO &&
                                                                  item.MES_PERIODO === this.modelUpdate.MES_PERIODO &&
                                                                  item.CORR_DOCUMENTO === this.modelUpdate.CORR_DOCUMENTO);
				this.models[vIndex] = this.modelUpdate;
				cancelRow();
			});
		} else {
			cancelRow();
		}
	}

	rowRemoving(e: any) {
		this.service
			.delete(this.fillParam(e.data.ANIO_PERIODO, e.data.MES_PERIODO, e.data.CORR_DOCUMENTO))
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.notifyFx('Registro eliminado con exito!', NotifyType.Success);
						e.component.refresh();
					} else {
						e.cancel = true;
						this.notifyFx(response.ErrorMessage, NotifyType.Error);
					}
				},
				error: (error: any) => {
					e.cancel = true;
					this.notifyFx(error, NotifyType.Error);
				},
			});
	}

	override bloquear(): void {
		this.dataForm.instance.getEditor('ANIO_PERIODO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('MES_PERIODO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_DOCUMENTO')?.option('readOnly', true);
    this.dataForm.instance.getEditor('NUMERO_DOCUMENTO_CORR')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_TIPO_DOC')?.option('readOnly', true);
		this.dataForm.instance.getEditor('NUMERO_DOCUMENTO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('FECHA_DOCUMENTO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('FECHA_VENCIMIENTO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_TIENDA')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_PROVEEDOR')?.option('readOnly', true);
		this.dataForm.instance.getEditor('NOMBRE_PROVEEDOR')?.option('readOnly', true);
		this.dataForm.instance.getEditor('DESCRIPCION_PARTIDA')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_CONDICION_PAGO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('DIAS_CREDITO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('ESTADO_DOCUMENTO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('ESTA_CONTABILIZADO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('TOTAL_DOCUMENTO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('TOTAL_NETO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('SALDO_DOCUMENTO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_TIPO_GASTO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_TIPO_PAGO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CANTIDAD')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_MOVIMIENTO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('ESTA_PROVISIONADO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_MONEDA')?.option('readOnly', true);
		this.dataForm.instance.getEditor('FACTOR_CAMBIO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('OPERADOR')?.option('readOnly', true);
		this.dataForm.instance.getEditor('SERIE')?.option('readOnly', true);
		this.dataForm.instance.getEditor('NUMERO_UNICO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('ESTADO_ADMINISTRATIVO')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CODIGO_GENERACION')?.option('readOnly', true);
		this.dataForm.instance.getEditor('NUMERO_CONTROL')?.option('readOnly', true);
		this.dataForm.instance.getEditor('SELLO_RECEPCION')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_TIPO_INVALIDACION')?.option('readOnly', true);
		this.dataForm.instance.getEditor('FECHA_ANULACION')?.option('readOnly', true);
		this.dataForm.instance.getEditor('HORA_ANULACION')?.option('readOnly', true);
		this.dataForm.instance.getEditor('MOTIVO_INVALIDACION')?.option('readOnly', true);
		this.dataForm.instance.getEditor('ANIO_PERIODO_REEMPLAZA')?.option('readOnly', true);
		this.dataForm.instance.getEditor('MES_PERIODO_REEMPLAZA')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_DOCUMENTO_REEMPLAZA')?.option('readOnly', true);
		this.dataForm.instance.getEditor('NUMERO_DUI_SOLICITA')?.option('readOnly', true);
		this.dataForm.instance.getEditor('NOMBRE_SOLICITA')?.option('readOnly', true);
		this.dataForm.instance.getEditor('NUMERO_DUI_RESPONSABLE')?.option('readOnly', true);
		this.dataForm.instance.getEditor('NOMBRE_RESPONSABLE')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CODIGO_GENERACION_INVALIDACION')?.option('readOnly', true);
		this.dataForm.instance.getEditor('SELLO_RECEPCION_INVALIDACION')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_TIPO_OPERACION')?.option('readOnly', true);
		this.dataForm.instance.getEditor('CORR_TIPO_GASTO_ISR')?.option('readOnly', true);
		this.readOnly = true;
	}

	override habilitar(): void {
		this.readOnly = false;
	}

	override setFocus() {
		setTimeout(() => {
			this.dataForm.instance.getEditor('CORR_TIPO_DOC')?.focus();
		});
	}
  override focusedRowChanged(e: any): void {
    this.model = e.row.data;
    this.modelUpdate = e.row.data;
    this.mostrarDetaDoc=(this.model.CLASE_DOCUMENTO === "NCR" || this.model.CLASE_DOCUMENTO === "NDB")
    this.tituloGridDetaDoc = this.mostrarDetaDoc ? 'Documentos Asociados' : '';
    this.refrescarBotones();
  }
	//#endregion

	selectedLookUpLista(vRow: any): any {
		return vRow[0].Key;
	}

  selectedLookUpCORR_TIPO_DOC(vRow: any): any {
    this.ES_ELECTRONICO = vRow[0].ES_ELECTRONICO;
    if (this.banderaMtto === UpdateType.Add) {
      this.model.CORR_TIPO_DOC=vRow[0].CORR_TIPO_DOC;
      this.consultarCOM_DOCUMENTO_TOTAL_PREVIEW();
    }
    this.mostrarDetaDoc=(vRow[0].CLASE_DOCUMENTO === "NCR" || vRow[0].CLASE_DOCUMENTO === "NDB")
    this.tituloGridDetaDoc = this.mostrarDetaDoc ? 'Documentos Asociados' : '';
    return vRow[0].CORR_TIPO_DOC;
  }

  selectedLookUpCORR_PROVEEDOR(vRow: any): any {
    const row = vRow?.[0];
    if (!row) {
      return null;
    }
    this.model.NOMBRE_PROVEEDOR = row.NOMBRE_PROVEEDOR ?? '';
    const corrCondicion = Number(row.CORR_CONDICION_PAGO ?? 0);
    if (corrCondicion !== 0) {
      const condicionAnterior = Number(this.model.CORR_CONDICION_PAGO ?? 0);
      const diasAnteriores = Number(this.model.DIAS_CREDITO ?? 0);
      this.model.CORR_CONDICION_PAGO = corrCondicion;
      const condicion = this.mCORR_CONDICION_PAGO?.find((item: any) => Number(item.CORR_CONDICION_PAGO) === corrCondicion);
      if (condicion) {
        this.model.DIAS_CREDITO = Number(condicion.DIAS_CREDITO ?? 0);
        this.model.NOMBRE_CONDICION_PAGO = condicion.NOMBRE_CONDICION_PAGO ?? '';
      }
      if (corrCondicion !== condicionAnterior || Number(this.model.DIAS_CREDITO ?? 0) !== diasAnteriores) {
        this.calcularFechaVencimiento();
      }
    }
    return row.CORR_PROVEEDOR;
  }

  selectedLookUpCORR_CONDICION_PAGO(vRow: any): any {
    const condicion = vRow?.[0];
    if (!condicion) {
      return null;
    }
    const corr = Number(condicion.CORR_CONDICION_PAGO ?? 0);
    const dias = Number(condicion.DIAS_CREDITO ?? 0);
    const cambia = corr !== Number(this.model.CORR_CONDICION_PAGO ?? 0) || dias !== Number(this.model.DIAS_CREDITO ?? 0);
    this.model.DIAS_CREDITO = dias;
    this.model.NOMBRE_CONDICION_PAGO = condicion.NOMBRE_CONDICION_PAGO ?? '';
    if (cambia) {
      this.calcularFechaVencimiento(dias);
    }
    return condicion.CORR_CONDICION_PAGO;
  }

  FECHA_DOCUMENTOValueChanged(e: any): void {
    if (!e?.event) {
      return;
    }
    this.model.FECHA_DOCUMENTO = e.value;
    this.calcularFechaVencimiento();
  }

  private enlazarCalculoVencimiento(): void {
    const fecha = this.items?.find((item: any) => item.dataField === 'FECHA_DOCUMENTO');
    if (fecha) {
      fecha.editorOptions = { ...fecha.editorOptions, onValueChanged: this.FECHA_DOCUMENTOValueChanged };
    }
    const dias = this.items?.find((item: any) => item.dataField === 'DIAS_CREDITO');
    if (dias) {
      dias.editorOptions = { ...dias.editorOptions, onValueChanged: this.DIAS_CREDITOValueChanged };
    }
  }

  private calcularFechaVencimiento(dias?: number): void {
    const fecha = this.fechaComoDate(this.model?.FECHA_DOCUMENTO);
    if (!fecha) {
      return;
    }
    const diasCredito = Number(dias ?? this.model?.DIAS_CREDITO ?? 0);
    this.model.FECHA_VENCIMIENTO = this.esCondicionCredito() && diasCredito > 0
      ? this.appInfoService.dateAdd(fecha, 'day', diasCredito)
      : fecha;
  }

  private esCondicionCredito(): boolean {
    const corr = Number(this.model?.CORR_CONDICION_PAGO ?? 0);
    const condicion = this.mCORR_CONDICION_PAGO?.find((item: any) => Number(item.CORR_CONDICION_PAGO) === corr);
    const nombre = String(condicion?.NOMBRE_CONDICION_PAGO ?? this.model?.NOMBRE_CONDICION_PAGO ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase();
    return nombre.includes('CREDITO');
  }

  private fechaComoDate(valor: any): Date | null {
    if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
      return new Date(valor.getFullYear(), valor.getMonth(), valor.getDate());
    }
    if (typeof valor === 'string') {
      const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(valor);
      if (partes) {
        return new Date(Number(partes[1]), Number(partes[2]) - 1, Number(partes[3]));
      }
    }
    const fecha = new Date(valor);
    if (Number.isNaN(fecha.getTime())) {
      return null;
    }
    return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  }

  selectedLookUpCORR_TIPO_GASTO(vRow: any): any {
    if (this.banderaMtto === UpdateType.Add) {
      this.model.CORR_TIPO_GASTO=vRow[0].CORR_TIPO_GASTO;
      this.consultarCOM_DOCUMENTO_TOTAL_PREVIEW();
    }
    return vRow[0].CORR_TIPO_GASTO;
  }
  DIAS_CREDITOValueChanged(e: any) {
    if (!e?.event) {
      return;
    }
    this.model.DIAS_CREDITO = Number(e.value ?? 0);
    this.calcularFechaVencimiento(this.model.DIAS_CREDITO);
  }

  customizeItem(item: any) {
		if (item && item.itemType === 'simple') {
			if (item.dataField === 'SERIE' || item.dataField === 'NUMERO_DOCUMENTO' || item.dataField === 'NUMERO_UNICO') {
				item.visible = !this.ES_ELECTRONICO;
      } else if(item.dataField === 'CODIGO_GENERACION' || item.dataField === 'SELLO_RECEPCION' || item.dataField === 'NUMERO_CONTROL'){
        item.visible = this.ES_ELECTRONICO;
      }
		}
	}

  Provisionar(): void {
    if (!this.model?.CORR_DOCUMENTO) {
      this.notifyFx('Guarde el documento antes de provisionar.', NotifyType.Warning);
      return;
    }
    if (this.documentoTieneProvision()) {
      this.btnProvisionar = '';
      this.notifyFx('Este documento ya tiene provisión.', NotifyType.Warning);
      return;
    }
    const dialogo = custom({
      title: 'Provisionar',
      messageHtml: 'Se creará la provisión y su contabilidad proyectada. El documento no cambia de estado. ¿Continuar?',
      buttons: [
        { text: 'Si', onClick: () => this.provisionarDocumento(true) },
        { text: 'No', onClick: () => false },
      ],
    });
    dialogo.show();
  }

  Aplicar(): void {
    if (!this.model?.CORR_DOCUMENTO) {
      this.notifyFx('Guarde el documento antes de aplicar.', NotifyType.Warning);
      return;
    }
    const pendiente = this.mensajeParaAplicar(this.provision, this.contabilidades, this.cantidadDocumentosProvision);
    if (pendiente) {
      this.notifyFx(pendiente, NotifyType.Warning);
      if (this.provision) {
        this.IndexTab = 2;
      }
      return;
    }
    const confirpreli = custom({
      title: 'Confirmación de Aplicar',
      messageHtml: 'Se aplicará el documento y se generará la partida con la contabilidad proyectada. ¿Continuar?',
      buttons: [
        { text: 'Si', onClick: () => this.confirmarAplicar() },
        { text: 'No', onClick: () => false },
      ],
    });
    confirpreli.show();
  }

  private confirmarAplicar(): void {
    this.loadingVisible = true;
    this.service
      .getProvision(this.model)
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (!response.Result) {
            this.loadingVisible = false;
            this.notifyFx(response.ErrorMessage, NotifyType.Error);
            return;
          }
          this.aplicarProvision(response.Data);
          const pendiente = this.mensajeParaAplicar(
            response.Data?.Provision,
            response.Data?.Conta,
            response.Data?.CantidadDocumentos
          );
          if (pendiente) {
            this.loadingVisible = false;
            this.notifyFx(pendiente, NotifyType.Warning);
            this.IndexTab = 2;
            return;
          }
          this.aplicarDocumentoYPartida();
        },
        error: (error: any) => {
          this.loadingVisible = false;
          this.notifyFx(this.mensajeError(error), NotifyType.Error);
        },
      });
  }

  private aplicarDocumentoYPartida(): void {
    this.service
      .update(this.model)
      .pipe(take(1))
      .subscribe({
        next: (guardado: any) => {
          if (!guardado.Result) {
            this.loadingVisible = false;
            this.notifyFx(guardado.ErrorMessage, NotifyType.Error);
            return;
          }
          this.service
            .Aplicar(this.model)
            .pipe(take(1))
            .subscribe({
              next: (aplicado: any) => {
                if (!(aplicado.Result && aplicado.ErrorCode === 0)) {
                  this.loadingVisible = false;
                  this.notifyFx(aplicado.ErrorMessage, NotifyType.Error);
                  return;
                }
                this.tomarDocumentoAplicado(aplicado.Data);
                this.service
                  .contabilizarProvision(this.model)
                  .pipe(take(1))
                  .subscribe({
                    next: (partida: any) => {
                      this.loadingVisible = false;
                      if (partida.Result && partida.ErrorCode === 0) {
                        this.aplicarProvision(partida.Data);
                        this.IndexTab = 2;
                        this.notifyFx('Documento aplicado y partida contabilizada.', NotifyType.Success);
                      } else {
                        this.consultarProvision();
                        this.notifyFx(
                          'El documento quedó aplicado, pero la partida no se generó. ' + (partida.ErrorMessage || ''),
                          NotifyType.Error
                        );
                      }
                    },
                    error: (error: any) => {
                      this.loadingVisible = false;
                      this.consultarProvision();
                      this.notifyFx(
                        'El documento quedó aplicado, pero la partida no se generó. ' + this.mensajeError(error),
                        NotifyType.Error
                      );
                    },
                  });
              },
              error: (error: any) => {
                this.loadingVisible = false;
                this.notifyFx(this.mensajeError(error), NotifyType.Error);
              },
            });
        },
        error: (error: any) => {
          this.loadingVisible = false;
          this.notifyFx(this.mensajeError(error), NotifyType.Error);
        },
      });
  }

  private tomarDocumentoAplicado(data: any): void {
    this.model = data;
    const vIndex = this.models.findIndex((item: any) => item.ANIO_PERIODO === data.ANIO_PERIODO &&
                                                        item.MES_PERIODO === data.MES_PERIODO &&
                                                        item.CORR_DOCUMENTO === data.CORR_DOCUMENTO);
    if (vIndex >= 0) {
      this.models[vIndex] = data;
    }
    this.habilitar();
    this.refrescarBotones();
    this.banderaMtto = UpdateType.Not_Defined;
    if (this.model.ESTADO_DOCUMENTO != 'DI' && this.model.ESTADO_DOCUMENTO != 'SO') {
      setTimeout(() => this.bloquear());
    }
    this.consultarPagos();
  }

  private documentoTieneProvision(): boolean {
    return !!this.provision?.CORR_PROVISION || this.cantidadDocumentosProvision > 0;
  }

  private mensajeParaAplicar(provision: any, conta: any[], cantidad: number): string {
    if (!provision) {
      return 'Este documento todavía no tiene provisión. Use Provisionar antes de aplicar.';
    }
    if (Number(cantidad) !== 1) {
      return 'Esta factura está en una provisión con otros documentos. Termine la contabilización en Provisión.';
    }
    const lineas = conta || [];
    if (lineas.length === 0) {
      return 'La provisión no tiene contabilidad proyectada.';
    }
    const ajena = lineas.some((linea: any) => linea.CORR_PROVISION !== provision.CORR_PROVISION
      || linea.ANIO_PERIODO !== provision.ANIO_PERIODO
      || linea.MES_PERIODO !== provision.MES_PERIODO);
    if (ajena) {
      return 'La contabilidad proyectada no pertenece a la provisión de este documento.';
    }
    const cargo = Math.round(lineas.reduce((total: number, linea: any) => total + Number(linea.MONTO_CARGO || 0), 0) * 100) / 100;
    const abono = Math.round(lineas.reduce((total: number, linea: any) => total + Number(linea.MONTO_ABONO || 0), 0) * 100) / 100;
    if (cargo !== abono || cargo === 0) {
      return 'El asiento no está cuadrado. El cargo debe ser igual al abono antes de aplicar.';
    }
    return '';
  }

  tabContabilidadVisible(): boolean {
    return this.model?.ESTADO_DOCUMENTO === 'AP' || !!this.provision;
  }

  tabPagosVisible(): boolean {
    return this.model?.ESTADO_DOCUMENTO === 'AP';
  }

  limpiarPagos(): void {
    this.pagos = [];
    this.mensajePagos = '';
  }

  consultarPagos(): void {
    if (this.model?.ESTADO_DOCUMENTO !== 'AP' || !this.model?.CORR_DOCUMENTO) {
      this.limpiarPagos();
      return;
    }
    this.service
      .getPagos(this.model)
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (response.Result) {
            this.pagos = response.Data || [];
            this.mensajePagos = '';
          } else {
            this.pagos = [];
            this.mensajePagos = response.ErrorMessage;
          }
        },
        error: (error: any) => {
          this.pagos = [];
          this.mensajePagos = this.mensajeError(error);
          this.notifyFx(this.mensajePagos, NotifyType.Error);
        },
      });
  }

  getTotalPagado(): number {
    return this.sumarPagos('AP');
  }

  getTotalPagoDigitado(): number {
    return this.sumarPagos('DI');
  }

  situacionPago(): string {
    const saldo = Math.round(Number(this.model?.SALDO_DOCUMENTO || 0) * 100) / 100;
    const pagado = this.getTotalPagado();
    if (pagado > 0 && saldo <= 0) {
      return 'Pagado';
    }
    if (pagado > 0) {
      return 'Pago parcial';
    }
    if (this.getTotalPagoDigitado() > 0) {
      return 'Pago en digitación';
    }
    return 'Sin pagos';
  }

  formatoMonto(valor: number): string {
    return Number(valor || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  formatoMontoColumna = (celda: { value: number }): string => this.formatoMonto(celda?.value);

  numeroSolicitudPago = (fila: any): string =>
    `${fila?.ANIO_PERIODO ?? ''} - ${fila?.MES_PERIODO ?? ''} - ${fila?.CORR_PAGO ?? ''}`;

  claseSituacionPago(): string {
    const situacion = this.situacionPago();
    if (situacion === 'Pagado') {
      return 'pagos-situacion-ok';
    }
    if (situacion === 'Pago parcial') {
      return 'pagos-situacion-parcial';
    }
    if (situacion === 'Pago en digitación') {
      return 'pagos-situacion-digitado';
    }
    return 'pagos-situacion-vacio';
  }

  private sumarPagos(estado: string): number {
    const total = (this.pagos || [])
      .filter((pago) => pago?.ESTADO_PAGO === estado)
      .reduce((suma, pago) => suma + (Number(pago?.MONTO_PAGO) || 0), 0);
    return Math.round(total * 100) / 100;
  }

  limpiarProvision(): void {
    if (this.IndexTab > 1) {
      this.IndexTab = 0;
    }
    this.provision = null;
    this.contabilidades = [];
    this.puedeEditarConta = false;
    this.mensajeProvision = '';
    this.nombrePartidaProvision = '';
    this.cantidadDocumentosProvision = 0;
    this.provisionConsultada = true;
    this.refrescarBotones();
  }

  aplicarProvision(data: any): void {
    this.provision = data?.Provision ?? null;
    this.contabilidades = data?.Conta || [];
    this.puedeEditarConta = !!data?.PuedeEditarConta;
    this.mensajeProvision = data?.Mensaje || '';
    this.nombrePartidaProvision = this.provision?.NOMBRE_PARTIDA || '';
    this.cantidadDocumentosProvision = data?.CantidadDocumentos || 0;
    this.provisionConsultada = true;
    this.refrescarBotones();
  }

  consultarProvision(): void {
    if (!this.model?.CORR_DOCUMENTO) {
      this.limpiarProvision();
      return;
    }
    this.provisionConsultada = false;
    this.refrescarBotones();
    this.service
      .getProvision(this.model)
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (response.Result) {
            this.aplicarProvision(response.Data);
          } else {
            this.mensajeProvision = response.ErrorMessage;
            this.provisionConsultada = true;
            this.refrescarBotones();
          }
        },
        error: (error: any) => {
          this.provisionConsultada = true;
          this.refrescarBotones();
          this.notifyFx(this.mensajeError(error), NotifyType.Error);
        },
      });
  }

  provisionarDocumento(mostrarExito: boolean): void {
    this.loadingVisible = true;
    this.service
      .provisionar(this.model)
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          this.loadingVisible = false;
          if (response.Result && response.ErrorCode === 0) {
            this.aplicarProvision(response.Data);
            this.IndexTab = 2;
            if (mostrarExito) {
              this.notifyFx('Provisión lista en Contabilidad.', NotifyType.Success);
            }
            if (this.mensajeProvision) {
              this.notifyFx(this.mensajeProvision, NotifyType.Warning);
            }
          } else {
            this.mensajeProvision = response.ErrorMessage;
            this.IndexTab = 2;
            this.notifyFx(response.ErrorMessage, NotifyType.Error);
          }
        },
        error: (error: any) => {
          this.loadingVisible = false;
          this.mensajeProvision = this.mensajeError(error);
          this.IndexTab = 2;
          this.notifyFx(this.mensajeProvision, NotifyType.Error);
        },
      });
  }

  reintentarProvision(): void {
    this.provisionarDocumento(true);
  }

  guardarDescripcionPartida(): void {
    if (!this.puedeEditarConta) {
      return;
    }
    this.service
      .actualizarPartidaProvision({
        ANIO_PERIODO: this.model.ANIO_PERIODO,
        MES_PERIODO: this.model.MES_PERIODO,
        CORR_DOCUMENTO: this.model.CORR_DOCUMENTO,
        NOMBRE_PARTIDA: this.nombrePartidaProvision,
      })
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (response.Result && response.ErrorCode === 0) {
            this.aplicarProvision(response.Data);
            this.notifyFx('Descripción de la partida actualizada.', NotifyType.Success);
          } else {
            this.notifyFx(response.ErrorMessage, NotifyType.Error);
          }
        },
        error: (error: any) => this.notifyFx(this.mensajeError(error), NotifyType.Error),
      });
  }

  regenerarProvisionConta(): void {
    const dialogo = custom({
      title: 'Regenerar contabilidad',
      messageHtml: 'Se borrará la proyección actual, incluidos los cambios manuales, y se volverá a armar. ¿Continuar?',
      buttons: [
        {
          text: 'Si',
          onClick: () => {
            this.loadingVisible = true;
            this.service
              .regenerarProvisionConta(this.model)
              .pipe(take(1))
              .subscribe({
                next: (response: any) => {
                  this.loadingVisible = false;
                  if (response.Result && response.ErrorCode === 0) {
                    this.aplicarProvision(response.Data);
                    this.notifyFx('Contabilidad regenerada.', NotifyType.Success);
                  } else {
                    this.notifyFx(response.ErrorMessage, NotifyType.Error);
                  }
                },
                error: (error: any) => {
                  this.loadingVisible = false;
                  this.notifyFx(this.mensajeError(error), NotifyType.Error);
                },
              });
          },
        },
        { text: 'No', onClick: () => false },
      ],
    });
    dialogo.show();
  }

  contaRowUpdating(e: any): void {
    if (!this.puedeEditarConta) {
      e.cancel = true;
      return;
    }
    const data = { ...e.oldData, ...e.newData };
    e.cancel = new Promise((resolve) => {
      this.service
        .actualizarProvisionConta(data, this.model)
        .pipe(take(1))
        .subscribe({
          next: (response: any) => {
            if (response.Result || response.ErrorCode === 0) {
              this.consultarProvision();
              resolve(false);
            } else {
              this.notifyFx(response.ErrorMessage, NotifyType.Error);
              resolve(true);
            }
          },
          error: (error: any) => {
            this.notifyFx(this.mensajeError(error), NotifyType.Error);
            resolve(true);
          },
        });
    });
  }

  getTotalCargo(): number {
    return this.sumarColumnaConta('MONTO_CARGO');
  }

  getTotalAbono(): number {
    return this.sumarColumnaConta('MONTO_ABONO');
  }

  getDiferenciaConta(): number {
    return Math.round((this.getTotalCargo() - this.getTotalAbono()) * 100) / 100;
  }

  asientoCuadrado(): boolean {
    return (this.contabilidades?.length ?? 0) > 0 && this.getDiferenciaConta() === 0;
  }

  private sumarColumnaConta(campo: 'MONTO_CARGO' | 'MONTO_ABONO'): number {
    const total = (this.contabilidades ?? []).reduce((suma, fila) => suma + (Number(fila?.[campo]) || 0), 0);
    return Math.round(total * 100) / 100;
  }

  mensajeError(error: any): string {
    return error?.error?.ErrorMessage || error?.message || 'No se pudo completar la operación.';
  }

 //#region <Totales>
  consultarCOM_DOCUMENTO_TOTAL() {
    const token = ++this.totalesPreviewToken;
    this.service
      .getAllCOM_DOCUMENTO_TOTAL({ANIO_PERIODO: this.model.ANIO_PERIODO, MES_PERIODO: this.model.MES_PERIODO,CORR_DOCUMENTO: this.model.CORR_DOCUMENTO})
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (token !== this.totalesPreviewToken || !response.Result) {
            return;
          }
          this.mCOM_DOCUMENTO_TOTAL = response.Data;
          if (this.mCOM_DOCUMENTO_TOTAL.length === 0) {
            this.consultarCOM_DOCUMENTO_TOTAL_PREVIEW();
          } else {
            this.aplicarMontosJsonPendientes();
          }
        },
        error: (error: any) => {
          this.notifyFx(error, NotifyType.Error);
        },
      });
  }

  consultarCOM_DOCUMENTO_TOTAL_PREVIEW() {
    const token = ++this.totalesPreviewToken;
    this.service
      .getAllCOM_DOCUMENTO_TOTAL_PREV({ANIO_PERIODO: this.model.ANIO_PERIODO, MES_PERIODO: this.model.MES_PERIODO,CORR_DOCUMENTO: this.model.CORR_DOCUMENTO,CORR_TIPO_GASTO: this.model.CORR_TIPO_GASTO,CORR_TIPO_DOC: this.model.CORR_TIPO_DOC})
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (token !== this.totalesPreviewToken || !response.Result) {
            return;
          }
          this.mCOM_DOCUMENTO_TOTAL = response.Data;
          this.aplicarMontosJsonPendientes();
        },
        error: (error: any) => {
          this.notifyFx(error, NotifyType.Error);
        },
      });
  }

  consultarCOM_DOCUMENTO_CR() {
		this.service
			.getAllCOM_DOCUMENTO_CR({ANIO_PERIODO: this.model.ANIO_PERIODO, MES_PERIODO: this.model.MES_PERIODO,CORR_DOCUMENTO: this.model.CORR_DOCUMENTO})
			.pipe(take(1))
			.subscribe({
				next: (response: any) => {
					if (response.Result) {
						this.mCOM_DOCUMENTO_RETENCION = response.Data;
            console.log('Componente inicializado', this.mCOM_DOCUMENTO_RETENCION)
					}
				},
				error: (error: any) => {
					this.notifyFx(error, NotifyType.Error);
				},

			});
	}

  gDataComDocumentoTotalRowUpdated(e: any) {
    if (e.data.PERMITE_EDITAR) {
      const isCanceled = new Promise((resolve, reject) => {
      this.loadingVisible = true;
      let insertDeta = (data: any) => {
        if (!data) {
          this.loadingVisible = false;
          resolve(true);
          return;
        }
        this.service
          .updateCOM_DOCUMENTO_TOTAL(data)
          .pipe(take(1))
          .subscribe({
            next: (response: any) => {
              if (!response.Result) {
                this.notifyFx(response.ErrorMessage, NotifyType.Error);
              } else {
                this.consultarCOM_DOCUMENTO_TOTAL();
              }
              this.loadingVisible = false;
              resolve(false);
            },
            error: (error: any) => {
              this.notifyFx(error, NotifyType.Error);
              this.loadingVisible = false;
              resolve(true);
            },
        });
      }
      if (this.banderaMtto === UpdateType.Add) {
        if (!this.service.esValido(this.model, this.notifyFx)) {
          this.loadingVisible = false;
          reject('Debe completar la información del documento');
        }
        this.guardar(insertDeta, e.data);
      } else if (this.banderaMtto === UpdateType.Update) {
        e.data.CORR_DOCUMENTO = this.model.CORR_DOCUMENTO;
        insertDeta(e.data);
      }
    });
    e.cancel = isCanceled;
      this.consultarCOM_DOCUMENTO_TOTAL();
    }
  }
  //#endregion

//#region <Documentos Electronicos>
  consultarCOM_JSON() {
    this.service
      .getAllCOM_JSON({OPCION_CONSULTA:2})
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (response.Result) {
            this.mCOM_JSON = response.Data;
          }
        },
        error: (error: any) => {
          this.notifyFx(error, NotifyType.Error);
        },
      });
  }
  MostrarDocumentosElectronicos() {
    this.tarjetaDte = null;
    this.mCOM_JSON_SELECCIONADO = null;
    this.tipoGastoJson = Number(this.model?.CORR_TIPO_GASTO ?? 0);
    this.popupVisibleJson = true;
  }

  guardarDocPopup() {
    const fila = this.mCOM_JSON_SELECCIONADO;
    if (!(Number(this.tipoGastoJson) > 0)) {
      this.notifyFx('Seleccione el tipo de gasto. Es obligatorio para calcular los rubros del documento.', NotifyType.Warning);
      return;
    }
    if (!fila?.DTE) {
      this.notifyFx('Suba un JSON de consumidor final (01) o crédito fiscal (03).', NotifyType.Warning);
      return;
    }
    if (this.banderaMtto !== UpdateType.Add) {
      this.nuevo();
    }
    const gasto = (this.mCORR_TIPO_GASTO ?? []).find((item: any) => Number(item?.CORR_TIPO_GASTO) === Number(this.tipoGastoJson));
    this.model.CORR_TIPO_GASTO = Number(this.tipoGastoJson);
    this.model.NOMBRE_TIPO_GASTO = gasto?.NOMBRE_TIPO_GASTO ?? '';
    this.aplicarDteAlFormulario(fila);
    this.popupVisibleJson = false;
    this.btnDocumentosElectronicos = '';
    this.btnVistaPrevia = 'Vista Legible';
  }

  hideDocPopup() {
    this.popupVisibleJson = false;
  }

  onFileChanged(event: any) {
    const archivo = event?.target?.files?.[0] as File | undefined;
    const input = event?.target as HTMLInputElement | undefined;
    if (!archivo) {
      return;
    }
    this.loadingVisible = true;
    const lector = new FileReader();
    lector.onload = async () => {
      try {
        let dte: any;
        try {
          dte = JSON.parse(String(lector.result ?? ''));
        } catch {
          this.notifyFx('El archivo no tiene un formato JSON válido.', NotifyType.Error);
          return;
        }
        this.vData = dte;
        const resultado = this.dteEsquema.validar(dte);
        if (!resultado.valido) {
          this.notifyFx(resultado.mensaje, NotifyType.Error);
          return;
        }
        this.mostrarJsonEnGrid(dte, resultado.tipoDte);
        this.notifyFx(`${resultado.nombreTipo} leído. Elija el tipo de gasto y pulse Aceptar.`, NotifyType.Success);
      } catch (error: any) {
        this.notifyFx(error?.message || 'No se pudo validar el JSON.', NotifyType.Error);
      } finally {
        this.loadingVisible = false;
        if (input) {
          input.value = '';
        }
      }
    };
    lector.onerror = () => {
      this.loadingVisible = false;
      this.notifyFx('No se pudo leer el archivo.', NotifyType.Error);
      if (input) {
        input.value = '';
      }
    };
    lector.readAsText(archivo, 'UTF-8');
  }

  private mostrarJsonEnGrid(dte: any, tipoDte: string): void {
    const identificacion = dte?.identificacion ?? {};
    const fecha = this.fechaComoDate(identificacion.fecEmi);
    const fila = {
      ANIO_PERIODO: fecha?.getFullYear() ?? 0,
      MES_PERIODO: fecha ? fecha.getMonth() + 1 : 0,
      CORR_DOCUMENTO: 0,
      FECHA_DOCUMENTO: fecha,
      NOMBRE_PROVEEDOR: dte?.emisor?.nombre ?? '',
      CODIGO_GENERACION: identificacion.codigoGeneracion ?? '',
      NUMERO_CONTROL: identificacion.numeroControl ?? '',
      SELLO_RECEPCION: dte?.selloRecibido ?? '',
      TOTAL_DOCUMENTO: Number(dte?.resumen?.totalPagar ?? 0),
      NOMBRE_TIPO_DTE: tipoDte === '03' ? 'Crédito fiscal' : 'Consumidor final',
      DTE: dte,
    };
    const resumen = dte?.resumen ?? {};
    const emisor = dte?.emisor ?? {};
    const operacion = Number(resumen.condicionOperacion ?? 0);
    this.tarjetaDte = {
      tipo: fila.NOMBRE_TIPO_DTE,
      fecha: fecha ? fecha.toLocaleDateString('es-SV') : '',
      emisor: emisor.nombre ?? '',
      nit: emisor.nit ?? '',
      nrc: emisor.nrc ?? '',
      numeroControl: fila.NUMERO_CONTROL,
      codigoGeneracion: fila.CODIGO_GENERACION,
      sello: fila.SELLO_RECEPCION,
      condicion: operacion === 2 ? 'Crédito' : operacion === 1 ? 'Contado' : '',
      total: this.formatearMonto(resumen.totalPagar),
      gravado: this.formatearMonto(resumen.totalGravada),
      iva: this.formatearMonto(tipoDte === '03' ? this.ivaCreditoFiscal(resumen) : resumen.totalIva),
      exento: this.formatearMonto(resumen.totalExenta),
      lineas: Array.isArray(dte?.cuerpoDocumento) ? dte.cuerpoDocumento.length : 0,
    };
    this.mCOM_JSON_SELECCIONADO = fila;
  }

  formatearMonto(valor: unknown): string {
    return Number(valor ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  private aplicarDteAlFormulario(fila: any): void {
    const dte = fila.DTE;
    const identificacion = dte?.identificacion ?? {};
    const resumen = dte?.resumen ?? {};
    const tipoDte = String(identificacion.tipoDte ?? '');
    const tipo = this.tipoDocumentoDesdeDte(tipoDte);
    if (!tipo) {
      this.notifyFx('No hay un tipo de documento de compras equivalente a este DTE.', NotifyType.Warning);
    } else {
      this.ES_ELECTRONICO = !!(tipo.ES_ELECTRONICO === true || tipo.ES_ELECTRONICO === 1);
      this.model.CORR_TIPO_DOC = tipo.CORR_TIPO_DOC;
      this.model.NOMBRE_TIPO_DOC = tipo.NOMBRE_TIPO_DOC ?? '';
      this.model.NOMBRE_CORTO_TIPO_DOC = tipo.NOMBRE_CORTO_TIPO_DOC ?? '';
      this.model.CLASE_DOCUMENTO = tipo.CLASE_DOCUMENTO ?? '';
      this.model.SUMA_RESTA = tipo.SUMA_RESTA ?? 0;
    }

    const fecha = this.fechaComoDate(identificacion.fecEmi) ?? new Date();
    this.model.FECHA_DOCUMENTO = fecha;
    this.model.ANIO_PERIODO_IVA = fecha.getFullYear();
    this.model.MES_PERIODO_IVA = fecha.getMonth() + 1;
    this.model.CODIGO_GENERACION = identificacion.codigoGeneracion ?? '';
    this.model.NUMERO_CONTROL = identificacion.numeroControl ?? '';
    this.model.SELLO_RECEPCION = dte?.selloRecibido ?? '';
    this.model.NUMERO_DOCUMENTO = this.numeroDocumentoDesdeControl(identificacion.numeroControl);
    const totalPagar = this.redondear(Number(resumen.totalPagar ?? 0));
    this.model.TOTAL_DOCUMENTO = totalPagar;
    this.model.SALDO_DOCUMENTO = totalPagar;

    const bases = this.basesDesdeResumen(tipoDte, resumen);
    const exento = this.redondear(Number(resumen.totalExenta ?? 0) - Number(resumen.descuExenta ?? 0));
    const noSujeto = this.redondear(Number(resumen.totalNoSuj ?? 0) - Number(resumen.descuNoSuj ?? 0));
    this.model.TOTAL_NETO = bases.gravadoSinIva;
    const lineas = Array.isArray(dte?.cuerpoDocumento) ? dte.cuerpoDocumento : [];
    this.model.CANTIDAD = this.redondear(lineas.reduce((suma: number, item: any) => suma + Number(item?.cantidad ?? 0), 0));

    this.resumenDteActual = resumen;
    this.montosJsonBase = { ...bases, exento, noSujeto };
    this.montosJsonParaGuardar = null;
    this.aplicarProveedorDesdeDte(dte?.emisor);
    this.aplicarCondicionDesdeDte(resumen);
    this.calcularFechaVencimiento();
    this.consultarCOM_DOCUMENTO_TOTAL_PREVIEW();
    setTimeout(() => this.dataForm?.instance?.repaint());
    this.notifyFx('Datos del DTE listos en el formulario. Revise proveedor, tipo de gasto y guarde.', NotifyType.Success);
  }

  private tipoDocumentoDesdeDte(tipoDte: string): any {
    const clase = tipoDte === '03' ? 'CCF' : 'FAC';
    const lista = (this.mCORR_TIPO_DOC ?? []).filter((item: any) => item?.CLASE_DOCUMENTO === clase);
    const electronicos = lista.filter((item: any) => item?.ES_ELECTRONICO === true || item?.ES_ELECTRONICO === 1);
    const candidatos = electronicos.length ? electronicos : lista;
    if (clase === 'FAC') {
      return candidatos.find((item: any) => !/excluido/i.test(String(item?.NOMBRE_TIPO_DOC ?? ''))) ?? candidatos[0];
    }
    return candidatos[0];
  }

  private aplicarProveedorDesdeDte(emisor: any): void {
    const proveedor = this.buscarProveedorPorEmisor(emisor);
    if (!proveedor) {
      this.model.CORR_PROVEEDOR = 0;
      this.model.NOMBRE_PROVEEDOR = emisor?.nombre ?? '';
      this.preguntarCrearProveedor(emisor);
      return;
    }
    this.model.CORR_PROVEEDOR = proveedor.CORR_PROVEEDOR;
    this.model.NOMBRE_PROVEEDOR = proveedor.NOMBRE_PROVEEDOR ?? emisor?.nombre ?? '';
  }

  private preguntarCrearProveedor(emisor: any): void {
    const nombre = emisor?.nombre ?? 'el emisor';
    const nit = emisor?.nit ?? '';
    const dialogo = custom({
      title: 'Proveedor no registrado',
      messageHtml: `No existe un proveedor con NIT ${nit} (${nombre}). Se puede crear solo con los datos del emisor, sin banco ni cuenta contable. ¿Crearlo ahora?`,
      buttons: [
        { text: 'Crear proveedor', onClick: () => true },
        { text: 'Elegir después', onClick: () => false },
      ],
    });
    dialogo.show().then((crear: boolean) => {
      if (crear) {
        this.iniciarAltaProveedor(emisor);
      }
    });
  }

  private iniciarAltaProveedor(emisor: any): void {
    this.emisorProveedorPendiente = emisor;
    this.cargarActividades(() => {
      const actividad = this.actividadPorCodigo(emisor?.codActividad);
      if (actividad) {
        this.crearProveedorMinimo(emisor, Number(actividad.CORR_ACTIVIDAD_ECONOMICA));
        return;
      }
      this.actividadProveedorSeleccionada = 0;
      this.popupActividadProveedor = true;
    });
  }

  confirmarActividadProveedor(): void {
    const corr = Number(this.actividadProveedorSeleccionada ?? 0);
    if (!(corr > 0)) {
      this.notifyFx('Seleccione la actividad económica del proveedor.', NotifyType.Warning);
      return;
    }
    this.popupActividadProveedor = false;
    this.crearProveedorMinimo(this.emisorProveedorPendiente, corr);
  }

  private crearProveedorMinimo(emisor: any, corrActividad: number): void {
    const direccion = emisor?.direccion;
    const complemento = typeof direccion === 'string' ? direccion : direccion?.complemento;
    this.loadingVisible = true;
    this.service.crearProveedorMinimo({
      NOMBRE: emisor?.nombre ?? '',
      NOMBRE_COMERCIAL: emisor?.nombreComercial ?? emisor?.nombre ?? '',
      NUMERO_NIT: emisor?.nit ?? '',
      NUMERO_NRC: emisor?.nrc ?? '',
      GIRO: emisor?.descActividad ?? '',
      DIRECCION: complemento ?? '',
      TELEFONO: emisor?.telefono ?? '',
      CORREO: emisor?.correo ?? '',
      CORR_ACTIVIDAD_ECONOMICA: corrActividad,
      CORR_CONDICION_PAGO: Number(this.model?.CORR_CONDICION_PAGO ?? 0),
    }).pipe(take(1)).subscribe({
      next: (response: any) => {
        this.loadingVisible = false;
        if (!response?.Result || response.ErrorCode !== 0) {
          this.notifyFx(response?.ErrorMessage || 'No se pudo crear el proveedor.', NotifyType.Error);
          return;
        }
        this.recargarProveedores(() => {
          this.aplicarProveedorCreado(emisor, response.Data);
          if (this.resumenDteActual) {
            this.aplicarCondicionDesdeDte(this.resumenDteActual);
            this.calcularFechaVencimiento();
          }
          this.notifyFx('Proveedor creado y seleccionado. Banco y cuenta contable se completan después, en Proveedores.', NotifyType.Success);
        });
      },
      error: (error: any) => {
        this.loadingVisible = false;
        const mensaje = error?.error?.ErrorMessage || error?.error?.errorMessage || error?.message || 'No se pudo crear el proveedor.';
        this.notifyFx(typeof mensaje === 'string' ? mensaje : 'No se pudo crear el proveedor.', NotifyType.Error);
      },
    });
  }

  private aplicarProveedorCreado(emisor: any, creado: any): void {
    const corr = Number(creado?.CORR_PROVEEDOR ?? 0);
    let proveedor = corr > 0
      ? (this.mCORR_PROVEEDOR ?? []).find((item: any) => Number(item?.CORR_PROVEEDOR) === corr)
      : null;
    if (!proveedor) {
      proveedor = this.buscarProveedorPorEmisor(emisor);
    }
    if (!proveedor && corr > 0) {
      proveedor = {
        CORR_PROVEEDOR: corr,
        CODIGO_PROVEEDOR: creado?.CODIGO_PROVEEDOR ?? this.soloDigitos(emisor?.nit),
        NOMBRE_PROVEEDOR: creado?.NOMBRE_PROVEEDOR ?? emisor?.nombre ?? '',
        NUMERO_NIT: creado?.NUMERO_NIT ?? emisor?.nit ?? '',
        CORR_CONDICION_PAGO: creado?.CORR_CONDICION_PAGO ?? 0,
      };
      this.mCORR_PROVEEDOR = [proveedor, ...(this.mCORR_PROVEEDOR ?? [])];
    }
    if (!proveedor) {
      this.notifyFx('El proveedor se creó, pero no apareció en el listado. Selecciónelo manualmente.', NotifyType.Warning);
      return;
    }
    this.model.CORR_PROVEEDOR = proveedor.CORR_PROVEEDOR;
    this.model.NOMBRE_PROVEEDOR = proveedor.NOMBRE_PROVEEDOR ?? emisor?.nombre ?? '';
  }

  private buscarProveedorPorEmisor(emisor: any): any {
    const nit = this.soloDigitos(emisor?.nit);
    if (!nit) {
      return null;
    }
    return (this.mCORR_PROVEEDOR ?? []).find((item: any) =>
      this.soloDigitos(item?.NUMERO_NIT) === nit || this.soloDigitos(item?.CODIGO_PROVEEDOR) === nit
    ) ?? null;
  }

  private recargarProveedores(alTerminar: () => void): void {
    this.appInfoService
      .getLookUp('COM_DOCUMENTO', 'GEN_PROVEEDOR', 'GetCORR_PROVEEDOR', undefined, environment.UrlGENERALAPI)
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (response.Result) {
            this.mCORR_PROVEEDOR = response.Data;
          }
          alTerminar();
        },
        error: (error: any) => {
          this.notifyFx(error, NotifyType.Error);
          alTerminar();
        },
      });
  }

  private cargarActividades(alTerminar: () => void): void {
    if (Array.isArray(this.mACTIVIDAD_ECONOMICA) && this.mACTIVIDAD_ECONOMICA.length > 0) {
      alTerminar();
      return;
    }
    this.appInfoService
      .getLookUp('COM_DOCUMENTO', 'GEN_ACTIVIDAD_ECONOMICA', 'GetCORR_ACTIVIDAD_ECONOMICA', undefined, environment.UrlGENERALAPI)
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          this.mACTIVIDAD_ECONOMICA = response?.Result ? response.Data : [];
          alTerminar();
        },
        error: (error: any) => {
          this.notifyFx(error, NotifyType.Error);
          this.mACTIVIDAD_ECONOMICA = [];
          alTerminar();
        },
      });
  }

  private actividadPorCodigo(codigo: unknown): any {
    const buscado = String(codigo ?? '').trim();
    if (!buscado) {
      return null;
    }
    return (this.mACTIVIDAD_ECONOMICA ?? []).find((item: any) => String(item?.CODIGO_ACTIVIDAD_ECONOMICA ?? '').trim() === buscado) ?? null;
  }

  private aplicarCondicionDesdeDte(resumen: any): void {
    const operacion = Number(resumen?.condicionOperacion ?? 0);
    const corr = operacion === 2 ? 2 : operacion === 1 ? 1 : 0;
    const condicion = (this.mCORR_CONDICION_PAGO ?? []).find((item: any) => Number(item?.CORR_CONDICION_PAGO) === corr);
    if (!condicion) {
      return;
    }
    this.model.CORR_CONDICION_PAGO = condicion.CORR_CONDICION_PAGO;
    this.model.NOMBRE_CONDICION_PAGO = condicion.NOMBRE_CONDICION_PAGO ?? '';
    const periodo = Number(resumen?.pagos?.[0]?.periodo ?? 0);
    this.model.DIAS_CREDITO = this.esCondicionCredito()
      ? (periodo > 0 ? periodo : Number(condicion.DIAS_CREDITO ?? 0))
      : 0;
  }

  private basesDesdeResumen(tipoDte: string, resumen: any): { gravadoIncluido: number; gravadoSinIva: number } {
    const gravada = this.redondear(Number(resumen?.totalGravada ?? 0) - Number(resumen?.descuGravada ?? 0));
    if (tipoDte === '01') {
      const iva = this.redondear(Number(resumen?.totalIva ?? 0));
      return { gravadoIncluido: gravada, gravadoSinIva: this.redondear(gravada - iva) };
    }
    const iva = this.ivaCreditoFiscal(resumen);
    return { gravadoSinIva: gravada, gravadoIncluido: this.redondear(gravada + iva) };
  }

  private ivaCreditoFiscal(resumen: any): number {
    const tributos = Array.isArray(resumen?.tributos) ? resumen.tributos : [];
    const iva = tributos.find((item: any) => String(item?.codigo ?? '') === '20');
    return this.redondear(Number(iva?.valor ?? 0));
  }

  private numeroDocumentoDesdeControl(numeroControl: unknown): string {
    const texto = String(numeroControl ?? '');
    const secuencia = (texto.split('-').pop() ?? '').replace(/^0+/, '');
    return (secuencia || texto).slice(0, 150);
  }

  private soloDigitos(valor: unknown): string {
    return String(valor ?? '').replace(/\D/g, '');
  }

  private redondear(valor: number): number {
    return Math.round((Number(valor) + Number.EPSILON) * 100) / 100;
  }

  private aplicarMontosJsonPendientes(): void {
    const montos = this.montosJsonBase;
    if (!montos || !Array.isArray(this.mCOM_DOCUMENTO_TOTAL)) {
      return;
    }
    let corrGravado = 0;
    let montoGravado = 0;
    let corrExento = 0;
    let corrNoSujeto = 0;
    this.mCOM_DOCUMENTO_TOTAL = this.mCOM_DOCUMENTO_TOTAL.map((fila: any) => {
      const clase = String(fila?.CLASE_RUBRO ?? '').trim();
      if (clase === 'GRA' && corrGravado === 0) {
        const incluido = fila?.IMPUESTO_INCLUIDO === 1 || fila?.IMPUESTO_INCLUIDO === true;
        montoGravado = incluido ? montos.gravadoIncluido : montos.gravadoSinIva;
        corrGravado = Number(fila.CORR_RUBRO ?? 0);
        return { ...fila, MONTO_RUBRO: montoGravado };
      }
      if (clase === 'EXE' && corrExento === 0) {
        corrExento = Number(fila.CORR_RUBRO ?? 0);
        return { ...fila, MONTO_RUBRO: montos.exento };
      }
      if (clase === 'NSU' && corrNoSujeto === 0) {
        corrNoSujeto = Number(fila.CORR_RUBRO ?? 0);
        return { ...fila, MONTO_RUBRO: montos.noSujeto };
      }
      return fila;
    });
    this.model.TOTAL_NETO = montoGravado;
    this.montosJsonParaGuardar = corrGravado > 0 || corrExento > 0 || corrNoSujeto > 0
      ? { corrGravado, montoGravado, corrExento, exento: montos.exento, corrNoSujeto, noSujeto: montos.noSujeto }
      : null;
    if (corrGravado === 0 && montos.gravadoIncluido > 0) {
      this.notifyFx('Este tipo de documento no tiene un rubro Gravado visible. El monto no se puede distribuir.', NotifyType.Warning);
    }
  }

  private persistirMontosJson(documento: any, alTerminar: () => void): void {
    const pendiente = this.montosJsonParaGuardar;
    this.montosJsonBase = null;
    this.montosJsonParaGuardar = null;
    const lineas = [
      { corr: Number(pendiente?.corrGravado ?? 0), monto: Number(pendiente?.montoGravado ?? 0) },
      { corr: Number(pendiente?.corrExento ?? 0), monto: Number(pendiente?.exento ?? 0) },
      { corr: Number(pendiente?.corrNoSujeto ?? 0), monto: Number(pendiente?.noSujeto ?? 0) },
    ].filter((linea) => linea.corr > 0 && linea.monto > 0);
    if (!lineas.length) {
      alTerminar();
      return;
    }
    const grabar = (indice: number) => {
      if (indice >= lineas.length) {
        alTerminar();
        return;
      }
      this.grabarRubroJson(documento, lineas[indice].corr, lineas[indice].monto, () => grabar(indice + 1));
    };
    grabar(0);
  }

  private grabarRubroJson(documento: any, corrRubro: number, monto: number, alTerminar: () => void): void {
    const body = {
      CORR_EMPRESA: documento.CORR_EMPRESA,
      ANIO_PERIODO: documento.ANIO_PERIODO,
      MES_PERIODO: documento.MES_PERIODO,
      CORR_DOCUMENTO: documento.CORR_DOCUMENTO,
      CORR_RUBRO: corrRubro,
      MONTO_RUBRO: monto,
    };
    const actualizar = () => {
      this.service.updateCOM_DOCUMENTO_TOTAL(body).pipe(take(1)).subscribe({
        next: (respuesta: any) => {
          if (!respuesta?.Result || respuesta.ErrorCode !== 0) {
            this.notifyFx(respuesta?.ErrorMessage || 'No se pudo actualizar el rubro del JSON.', NotifyType.Error);
          }
          alTerminar();
        },
        error: (error: any) => {
          this.notifyFx(error, NotifyType.Error);
          alTerminar();
        },
      });
    };
    this.service.insertCOM_DOCUMENTO_TOTAL(body).pipe(take(1)).subscribe({
      next: (respuesta: any) => {
        if (respuesta?.Result && respuesta.ErrorCode === 0) {
          alTerminar();
          return;
        }
        actualizar();
      },
      error: () => actualizar(),
    });
  }
  onFileChangedPDF(event:any) {
    var selectedFile = event.target.files[0];
    const fileReader = new FileReader();

    if (this.mCOM_JSON_SELECCIONADO == undefined)
    {
      this.notifyFx("Debe seleccionar un documento!", NotifyType.Error);
      fileReader.onerror = (error:any) => {
        this.notifyFx(error, NotifyType.Error);
        if (this.fileInputPDF) {
          this.fileInputPDF.nativeElement.value = '';
        }
      }
    }
    else
    {
      fileReader.readAsDataURL(selectedFile);
      fileReader.onload = () => {
        const formData = new FormData();
          formData.append('CORR_EMPRESA', this.mCOM_JSON_SELECCIONADO.CORR_EMPRESA_FE.toString());
          formData.append('CORR_DOCUMENTO', this.mCOM_JSON_SELECCIONADO.CORR_DOCUMENTO_FE.toString());
          formData.append('NOMBRE_DOCUMENTO', selectedFile.name);
          formData.append('DESCRIPCION_DOCUMENTO', selectedFile.name.toString());
          formData.append('CORR_TIPO_DOCUMENTO', '1');
          formData.append('RUTA_DOCUMENTO', '-');
          formData.append('NOMBRE_ARCHIVO',  selectedFile.name);
          formData.append('FOTO_DOCUMENTO', selectedFile, selectedFile.name);
        this.service
        .postPDF(formData)
        .pipe(take(1))
        .subscribe({
          next: (response: any) => {
            if (response.Result) {
              this.notifyFx('PDF Cargado con exito!', NotifyType.Success);
            } else {
              this.notifyFx(response.ErrorMessage, NotifyType.Error);
            }
            if (this.fileInputPDF) {
              this.fileInputPDF.nativeElement.value = '';
            }
          },
          error: (error: any) => {
            this.notifyFx(error, NotifyType.Error);
            if (this.fileInputPDF) {
              this.fileInputPDF.nativeElement.value = '';
            }
          },
        });
      }
      fileReader.onerror = (error:any) => {
        this.notifyFx(error, NotifyType.Error);
        if (this.fileInputPDF) {
          this.fileInputPDF.nativeElement.value = '';
        }
      }
    }
  }

  gDataComJsonDocRowDblClick(e: any) {
    /*if (e.rowType === 'data') {
        this.loadingVisible = true;
        const param = {
          CORR_EMPRESA: e.data.CORR_EMPRESA_FE,
          CORR_DOCUMENTO: e.data.CORR_DOCUMENTO_FE
        };
        this.service
        .getDoc(param)
        .pipe(take(1))
        .subscribe({
          next: (vDoc: any) => {
            if (vDoc != undefined) {
              this.PDF = this.sanitization.bypassSecurityTrustResourceUrl(window.URL.createObjectURL(vDoc));
            } else {
              this.notifyFx("Error al generar documento", NotifyType.Error);
            }
            this.loadingVisible = false;
          },
          error: (error: any) => {
            this.loadingVisible = false;
            this.notifyFx(error.error, NotifyType.Error);
          },
        });
        this.popupVisiblePdf = true;
      }*/
  }

  MostrarVistaPreviaModal() {
    this.loadingVisible = true;
    const param = {
      CORR_EMPRESA: this.mCOM_JSON_SELECCIONADO.CORR_EMPRESA_FE,
      CORR_DOCUMENTO: this.mCOM_JSON_SELECCIONADO.CORR_DOCUMENTO_FE
    };
    this.service
      .getDoc(param)
      .pipe(take(1))
      .subscribe({
        next: (vDoc: any) => {
          if (vDoc != undefined) {
            this.PDF = this.sanitization.bypassSecurityTrustResourceUrl(window.URL.createObjectURL(vDoc));
          } else {
            this.notifyFx("Error al generar documento", NotifyType.Error);
          }
          this.loadingVisible = false;
        },
        error: (error: any) => {
          this.loadingVisible = false;
          this.notifyFx(error.error, NotifyType.Error);
        },
    });
    this.popupVisiblePdf = true;
  }

  MostrarVistaPrevia() {
    this.loadingVisible = true;
    const param = {
      CORR_EMPRESA: this.model.CORR_EMPRESA_FE,
      CORR_DOCUMENTO: this.model.CORR_DOCUMENTO_FE
    };
    this.service
    .getDoc(param)
    .pipe(take(1))
    .subscribe({
      next: (vDoc: any) => {
        if (vDoc != undefined) {
          this.PDF = this.sanitization.bypassSecurityTrustResourceUrl(window.URL.createObjectURL(vDoc));
        } else {
          this.notifyFx("Error al generar documento", NotifyType.Error);
        }
        this.loadingVisible = false;
      },
      error: (error: any) => {
        this.loadingVisible = false;
        this.notifyFx(error.error, NotifyType.Error);
      },
    });
    this.popupVisiblePdf = true;
  }
//#endregion
//#region <Metodos Detalle de Documentos>
  consultarCOM_DOCUMENTO_DETA_DOC() {
    this.service
      .getAllCOM_DOCUMENTO_DETA_DOC({
        ANIO_PERIODO: this.model.ANIO_PERIODO,
        MES_PERIODO: this.model.MES_PERIODO,
        CORR_DOCUMENTO: this.model.CORR_DOCUMENTO
      })
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (response.Result) {
            this.mCOM_DOCUMENTO_DETA_DOC = response.Data;
          } else {
            this.notifyFx(response.ErrorMessage, NotifyType.Error);
          }
        },
        error: (error: any) => {
          this.notifyFx(error, NotifyType.Error);
        },
      });
  }
  consultarCOM_DOCUMENTO_DETA_DOC_DISPONIBLES() {
    this.service
      .getAllCOM_DOCUMENTO_DETA_DOC_DISPONIBLES({
        FECHA_INICIAL: this.vFECHA_INICIAL_MODAL.toISOString(),
        FECHA_FINAL: this.vFECHA_FINAL_MODAL.toISOString(),
        ANIO_PERIODO: this.model.ANIO_PERIODO,
        MES_PERIODO: this.model.MES_PERIODO,
        CORR_DOCUMENTO: this.model.CORR_DOCUMENTO,
        CORR_PROVEEDOR: this.model.CORR_PROVEEDOR,
      })
      .pipe(take(1))
      .subscribe({
        next: (response: any) => {
          if (response.Result) {
            this.mCOM_DOCUMENTO_DETA_DOC_DISPONIBLES = response.Data;
          } else {
            this.notifyFx(response.ErrorMessage, NotifyType.Error);
          }
        },
        error: (error: any) => {
          this.notifyFx(error, NotifyType.Error);
        },
      });
  }
  MostrarDetalleDocumentos() {
    this.vFECHA_INICIAL_MODAL = this.appInfoService.dateAdd(
      this.appInfoService.getDate(),
      'month',
      -1
    );
    this.vFECHA_FINAL_MODAL = this.appInfoService.getDate();
    this.popupVisibleDetaDoc = true;
    this.guardarSinSalirDetaDoc();
  }
  guardarDetaDocPopup() {
    this.guardarDetaDoc();
    this.popupVisibleDetaDoc = false;
  }

  hideDetaDocPopup() {
    this.popupVisibleDetaDoc = false;
  }
  OnValueChangeFECHA_INICIAL_MODAL(e: any) {
    this.vFECHA_INICIAL_MODAL = e.value;
  }

  OnValueChangeFECHA_FINAL_MODAL(e: any) {
    this.vFECHA_FINAL_MODAL = e.value;
  }
  selectTodos() {
    this.mCOM_DOCUMENTO_DETA_DOC_DISPONIBLES.forEach((x: any) => {
      x.SELECCION = true;
      x.MONTO_INGRESO = x.MONTO_INICIAL;
    });
  }

  selectNinguno() {
    this.mCOM_DOCUMENTO_DETA_DOC_DISPONIBLES.forEach((x: any) => {
      x.SELECCION = false;
      x.MONTO_INGRESO = 0;
    });
  }

  guardarDetaDoc(){
    if(
      this.mCOM_DOCUMENTO_DETA_DOC_DISPONIBLES.filter((x: any) => x.SELECCION).length >= 0
    ){
      this.mCOM_DOCUMENTO_DETA_DOC_DISPONIBLES
      .filter((x: any) => x.SELECCION)
      .forEach((x: any) => {
        x.ANIO_PERIODO = this.model.ANIO_PERIODO;
        x.MES_PERIODO = this.model.MES_PERIODO;
        x.CORR_DOCUMENTO = this.model.CORR_DOCUMENTO;
        this.service
        .insertCOM_DOCUMENTO_DETA_DOC(x)
        .pipe(take(1))
        .subscribe({
          next: (response: any) => {
            if (response.Result) {
              this.notifyFx('Detalle de Documento agregado con exito!', NotifyType.Success);
              this.consultarCOM_DOCUMENTO_DETA_DOC();
              this.consultarCOM_DOCUMENTO_TOTAL();
            } else {
              this.notifyFx(response.ErrorMessage, NotifyType.Error);
            }
          },
          error: (error: any) => {
            this.notifyFx(error, NotifyType.Error);
          },
        });
      });
    }
    else{
      this.notifyFx('Debe seleccionar al menos un documento', NotifyType.Error);
      return;
    }
    this.popupVisibleDetaDoc = false;
  }

  gDataComDocumentoDetaDocRowRemoving(e: any) {
    const isCanceled = new Promise((resolve, reject) => {
      if (this.model.ESTADO_DOCUMENTO != 'DI') {
        this.loadingVisible = false;
        reject('No se puede eliminar el documento Debe estar en Digitado...');
        return;
      }
      this.loadingVisible = true;
      this.service
        .deleteCOM_DOCUMENTO_DETA_DOC(e.data)
        .pipe(take(1))
        .subscribe({
          next: (response: any) => {
            if (response.Result) {
              this.loadingVisible = false;
              this.notifyFx(
                'Registro eliminado con exito!',
                NotifyType.Success
              );
              this.consultarCOM_DOCUMENTO_DETA_DOC();
              this.consultarCOM_DOCUMENTO_TOTAL();
              resolve(false);
            } else {
              this.loadingVisible = false;
              reject(response.ErrorMessage);
            }
          },
          error: (error: any) => {
            e.cancel = true;
            this.loadingVisible = false;
            this.notifyFx(error, NotifyType.Error);
          },
        });
    });
    e.cancel = isCanceled;
  }
  MontoIngresoSetCellValue(newData: any, value: any, currentRowData: any) {
    const column = this as any;

    newData.MONTO_FINAL = (currentRowData.MONTO_INICIAL - (value * currentRowData.SUMA_RESTA)).toFixed(2);
    if(!currentRowData.SELECCION){newData.SELECCION = value > 0 }


    column.defaultSetCellValue(newData, value);
  }
  SeleccionSetCellValue(newData: any, value: any, currentRowData: any) {
    const column = this as any;

    if (value && currentRowData.MONTO_INGRESO === 0) {
      newData.MONTO_INGRESO = currentRowData.MONTO_INICIAL;
      newData.MONTO_FINAL = currentRowData.MONTO_INICIAL - (currentRowData.MONTO_INICIAL * currentRowData.SUMA_RESTA);
    } else if (!value) {
      newData.MONTO_INGRESO = 0;
      newData.MONTO_FINAL = currentRowData.MONTO_INICIAL * currentRowData.SUMA_RESTA;
    }

    column.defaultSetCellValue(newData, value);
  }
//#endregion
//#region CR
   GenerarCR() {
    this.popupVisibleCR = true;
    this.mDocumentoCR.CORR_EMPRESA = 0
    this.mDocumentoCR.ANIO_PERIODO = 0
    this.mDocumentoCR.MES_PERIODO = 0
    this.mDocumentoCR.CORR_DOCUMENTO = 0
    this.mDocumentoCR.DESCRIPCION_DOCUMENTO = ""
}

guardarDocPopupCR() {
  const nacional = this.mDocumentoCR.ES_NACIONAL === true;
  const extranjero = this.mDocumentoCR.ES_EXTRANJERO === true;
  const descripcion = (this.mDocumentoCR.DESCRIPCION_DOCUMENTO || '').trim();

  if (!nacional && !extranjero) {
    this.notifyFx('Debe seleccionar al menos una opción: Nacional o Extranjero', NotifyType.Error);
    return;
  }

  if (nacional && extranjero) {
    this.notifyFx('Debe seleccionar solo una opción: Nacional o Extranjero', NotifyType.Error);
    return;
  }

  if (!descripcion || descripcion.length < 3) {
    this.notifyFx('Debe ingresar una descripción válida (mínimo 3 caracteres)', NotifyType.Error);
    return;
  }

  this.mDocumentoCR.CORR_EMPRESA = this.model.CORR_EMPRESA
  this.mDocumentoCR.ANIO_PERIODO = this.model.ANIO_PERIODO
  this.mDocumentoCR.MES_PERIODO = this.model.MES_PERIODO
  this.mDocumentoCR.CORR_DOCUMENTO = this.model.CORR_DOCUMENTO

  console.log('Nacional:', nacional);
  console.log('Extranjero:', extranjero);
  console.log('Descripción:', descripcion);
  console.log('MODELO:', this.mDocumentoCR);

    const confirpreli = custom({
    title: 'Confirmación de Generación',
    messageHtml: '¿Realmente Quiere Generar el Comprobante de Retención?',
    buttons: [
      {
        text: 'Si',
        onClick: (e: any) => {
          this.loadingVisible = true;
          this.service
            .GenerarCR(this.mDocumentoCR)
            .pipe(take(1))
            .subscribe({
              next: (response: any) => {
                if (response.Result) {
                  this.notifyFx('Generado con exito..!', NotifyType.Success);
                  this.model = response.Data;
                  const vIndex = this.models.findIndex((item: any) => item.ANIO_PERIODO === response.Data.ANIO_PERIODO &&
                                                                      item.MES_PERIODO === response.Data.MES_PERIODO &&
                                                                      item.CORR_DOCUMENTO === response.Data.CORR_DOCUMENTO);
                  this.models[vIndex] = response.Data;
                  //this.habilitar();
                  this.refrescarBotones();
                  this.consultarCOM_DOCUMENTO_CR();
                  this.banderaMtto = UpdateType.Not_Defined;
                  if (this.model.ESTADO_DOCUMENTO != 'DI' && this.model.ESTADO_DOCUMENTO != 'SO') {
                    setTimeout(() => {
                      this.bloquear();
                    });
                  }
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
        },
      },
      {
        text: 'No',
        onClick: (e: any) => false,
      },
    ],
  });
  confirpreli.show().then((dialogResult: any) => {});
  this.popupVisibleCR = false;
  }

  hideDocPopupCR() {
    this.popupVisibleCR = false;
  }

//#endregion CR

//#region anular CR
   AnularCR() {
    this.popupVisibleAnularCR = true;
    this.mDocumentoAnularCR.CORR_EMPRESA = 0
    this.mDocumentoAnularCR.ANIO_PERIODO = 0
    this.mDocumentoAnularCR.MES_PERIODO = 0
    this.mDocumentoAnularCR.CORR_DOCUMENTO = 0
    this.mDocumentoAnularCR.MOTIVO_ANULACION = ""
}

guardarDocPopupAnularCR() {

  const MotivoAnulacion = (this.mDocumentoAnularCR.MOTIVO_ANULACION || '').trim();

  if (!MotivoAnulacion || MotivoAnulacion.length < 3) {
    this.notifyFx('Debe ingresar un motivo de anulación válida (mínimo 3 caracteres)', NotifyType.Error);
    return;
  }

  this.mDocumentoAnularCR.CORR_EMPRESA = this.model.CORR_EMPRESA
  this.mDocumentoAnularCR.ANIO_PERIODO = this.model.ANIO_PERIODO
  this.mDocumentoAnularCR.MES_PERIODO = this.model.MES_PERIODO
  this.mDocumentoAnularCR.CORR_DOCUMENTO = this.model.CORR_DOCUMENTO


    const confirpreli = custom({
    title: 'Confirmación de Anulación',
    messageHtml: '¿Realmente Quiere Anular el Comprobante de Retención?',
    buttons: [
      {
        text: 'Si',
        onClick: (e: any) => {
          this.loadingVisible = true;
          this.service
            .AnularCR(this.mDocumentoAnularCR)
            .pipe(take(1))
            .subscribe({
              next: (response: any) => {
                if (response.Result) {
                  this.notifyFx('Anulación con exito..!', NotifyType.Success);
                  this.model = response.Data;
                  const vIndex = this.models.findIndex((item: any) => item.ANIO_PERIODO === response.Data.ANIO_PERIODO &&
                                                                      item.MES_PERIODO === response.Data.MES_PERIODO &&
                                                                      item.CORR_DOCUMENTO === response.Data.CORR_DOCUMENTO);
                  this.models[vIndex] = response.Data;
                  //this.habilitar();
                  this.refrescarBotones();
                  this.consultarCOM_DOCUMENTO_CR();
                  this.banderaMtto = UpdateType.Not_Defined;
                  if (this.model.ESTADO_DOCUMENTO != 'DI' && this.model.ESTADO_DOCUMENTO != 'SO') {
                    setTimeout(() => {
                      this.bloquear();
                    });
                  }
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
        },
      },
      {
        text: 'No',
        onClick: (e: any) => false,
      },
    ],
  });
  confirpreli.show().then((dialogResult: any) => {});
  this.popupVisibleAnularCR = false;
  }

  hideDocPopupAnularCR() {
    this.popupVisibleAnularCR = false;
  }

//#endregion anular CR
}
