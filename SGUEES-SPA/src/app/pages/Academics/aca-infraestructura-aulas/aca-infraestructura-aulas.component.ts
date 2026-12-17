import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, Subject, takeUntil, finalize } from 'rxjs';
import { confirm } from 'devextreme/ui/dialog';
import { CBaseComponent } from 'src/app/FxAPI/CBaseComponent.component';
import { AppInfoService } from 'src/app/shared/services/app-info.service';
import { NotifyType } from 'src/app/shared/models/NotifyType';
import { getApiErrorMessage } from 'src/app/shared/mtto/mtto-api-messages';
import { AcaInfraestructuraService } from './aca-infraestructura-aulas.service';
import { InfraCatalogos, InfraColumna, InfraEdicion, InfraEntidad, InfraFila, InfraSede } from './models/infraestructura';

@Component({ standalone: false, selector: 'app-aca-infraestructura-aulas', templateUrl: './aca-infraestructura-aulas.component.html', styleUrls: ['./aca-infraestructura-aulas.component.scss'] })
export class AcaInfraestructuraComponent extends CBaseComponent implements OnInit, OnDestroy {
  tab = 0;
  entidad: InfraEntidad = 'Aulas';
  busy = false;
  listo = false;
  draft: InfraEdicion | null = null;
  editando = false;
  nivelInstalacion: InfraFila | null = null;
  sede: number | null = null;
  instalacion: number | null = null;
  mostrarInactivos = false;
  categorias: InfraFila[] = [];
  sedes: InfraSede[] = [];
  instalaciones: InfraFila[] = [];
  niveles: InfraFila[] = [];
  aulas: InfraFila[] = [];
  rows: InfraFila[] = [];
  columnas: InfraColumna[] = [];
  instalacionesFiltro: InfraFila[] = [];
  sedesEditor: InfraSede[] = [];
  categoriasEditor: InfraFila[] = [];
  instalacionesEditor: InfraFila[] = [];
  nivelesEditor: InfraFila[] = [];
  requiereNivel = false;
  capacidadTotal = 0;
  readonly disponibilidades = [{ id: 'DISPONIBLE', nombre: 'Disponible' }, { id: 'MANTENIMIENTO', nombre: 'Mantenimiento' }, { id: 'FUERA_SERVICIO', nombre: 'Fuera de servicio' }];
  readonly tabs = ['Aulas y espacios', 'Instalaciones y niveles', 'Categorías'];
  private original = '';
  private readonly destroy$ = new Subject<void>();

  constructor(public override appInfoService: AppInfoService, public override router: ActivatedRoute, private service: AcaInfraestructuraService) { super(appInfoService, router); }
  ngOnInit(): void { this.cargar(); }
  ngOnDestroy(): void { this.permiteSalir = true; this.destroy$.next(); this.destroy$.complete(); }
  cargar(): void {
    if (this.busy || this.draft) return;
    this.busy = true;
    forkJoin({ catalogos: this.service.catalogos(), instalaciones: this.service.listar('Instalaciones'), niveles: this.service.listar('Niveles'), aulas: this.service.listar('Aulas') })
      .pipe(takeUntil(this.destroy$), finalize(() => this.busy = false)).subscribe({ next: data => {
        const error = Object.values(data).find(r => !r.Result); if (error) { this.error(error); return; }
        const catalogos = data.catalogos.Data as InfraCatalogos;
        this.categorias = catalogos.Categorias; this.sedes = catalogos.Sedes;
        this.instalaciones = data.instalaciones.Data ?? []; this.niveles = data.niveles.Data ?? []; this.aulas = data.aulas.Data ?? [];
        this.listo = true; this.aplicarFiltros();
      }, error: e => this.error(e) });
  }
  cambiarTab(index: number): void {
    if (this.busy || this.draft) return;
    this.tab = index; this.nivelInstalacion = null;
    this.entidad = index === 0 ? 'Aulas' : index === 1 ? 'Instalaciones' : 'Categorias'; this.aplicarFiltros();
  }
  cambiarSede(): void { this.instalacion = null; this.nivelInstalacion = null; if (this.entidad === 'Niveles') this.entidad = 'Instalaciones'; this.aplicarFiltros(); }
  aplicarFiltros(): void {
    this.instalacionesFiltro = this.instalaciones.filter(x => (!this.sede || x.CORR_SEDE === this.sede) && (this.mostrarInactivos || x.ACTIVO));
    const source = this.entidad === 'Aulas' ? this.aulas : this.entidad === 'Instalaciones' ? this.instalaciones : this.entidad === 'Niveles' ? this.niveles : this.categorias;
    this.rows = source.filter(x => (this.mostrarInactivos || x.ACTIVO)
      && (this.entidad === 'Categorias' || !this.sede || x.CORR_SEDE === this.sede)
      && (this.entidad !== 'Aulas' || !this.instalacion || x.CORR_INFRAESTRUCTURA === this.instalacion)
      && (this.entidad !== 'Niveles' || x.CORR_INFRAESTRUCTURA === this.nivelInstalacion?.CORR_INFRAESTRUCTURA));
    this.capacidadTotal = this.entidad === 'Aulas' ? this.rows.reduce((sum, x) => sum + (x.CAPACIDAD ?? 0), 0) : 0;
    this.columnas = this.entidad === 'Aulas' ? [
      { dataField: 'CODIGO', caption: 'Código', width: 110 }, { dataField: 'NOMBRE', caption: 'Aula / espacio', minWidth: 190 },
      { dataField: 'NOMBRE_SEDE', caption: 'Sede', minWidth: 120 }, { dataField: 'NOMBRE_INSTALACION', caption: 'Instalación', minWidth: 150 },
      { dataField: 'NOMBRE_NIVEL', caption: 'Nivel', width: 120 }, { dataField: 'CAPACIDAD', caption: 'Capacidad', width: 100 },
      { dataField: 'DISPONIBILIDAD', caption: 'Disponibilidad', cellTemplate: 'disponibilidad', width: 155 }
    ] : this.entidad === 'Instalaciones' ? [
      { dataField: 'CODIGO', caption: 'Código', width: 110 }, { dataField: 'NOMBRE', caption: 'Instalación', minWidth: 200 },
      { dataField: 'NOMBRE_SEDE', caption: 'Sede', minWidth: 140 }, { dataField: 'NOMBRE_CATEGORIA', caption: 'Categoría', width: 130 },
      { dataField: 'CANT_NIVELES', caption: 'Niveles', width: 90 }, { dataField: 'CANT_AULAS', caption: 'Aulas', width: 80 },
      { dataField: 'DISPONIBILIDAD', caption: 'Disponibilidad', cellTemplate: 'disponibilidad', width: 155 }
    ] : this.entidad === 'Niveles' ? [
      { dataField: 'NUMERO', caption: 'Número', width: 100 }, { dataField: 'NOMBRE', caption: 'Nivel', minWidth: 200 }, { dataField: 'CANT_AULAS', caption: 'Aulas', width: 100 }
    ] : [{ dataField: 'CODIGO', caption: 'Código', width: 140 }, { dataField: 'NOMBRE', caption: 'Categoría', minWidth: 200 }, { dataField: 'REQUIERE_NIVEL', caption: 'Requiere nivel para aulas', cellTemplate: 'requiereNivel', width: 210 }];
  }
  administrarNiveles(row: InfraFila): void {
    if (this.busy || this.draft) return;
    this.nivelInstalacion = row; this.entidad = 'Niveles'; this.aplicarFiltros();
  }
  volverInstalaciones(): void { if (!this.busy && !this.draft) { this.nivelInstalacion = null; this.entidad = 'Instalaciones'; this.aplicarFiltros(); } }
  nuevo(): void {
    if (!this.permiteAdd || this.busy || !this.listo || this.draft) return;
    const sede = this.sede ?? this.nivelInstalacion?.CORR_SEDE ?? this.sedes.find(x => x.ACTIVO)?.CORR_SEDE ?? 0;
    this.abrir({ CORR_EMPRESA: 0, ACTIVO: true, VERSION_REGISTRO: null, NOMBRE: '', CORR_SEDE: sede,
      CORR_INFRAESTRUCTURA: this.entidad === 'Instalaciones' ? 0 : this.nivelInstalacion?.CORR_INFRAESTRUCTURA ?? this.instalacion ?? 0,
      CORR_CATEGORIA: this.entidad === 'Categorias' ? 0 : this.categorias.find(x => x.ACTIVO)?.CORR_CATEGORIA ?? 0,
      CORR_NIVEL: this.entidad === 'Niveles' ? 0 : null }, false);
  }
  editar(row: InfraFila): void { if (this.permiteEdit && !this.busy && !this.draft) this.abrir(row, true); }
  private abrir(row: InfraFila, update: boolean): void {
    this.editando = update;
    this.draft = { CODIGO: '', CORR_CATEGORIA: 0, CORR_FACULTAD: null, REQUIERE_NIVEL: false, CORR_INFRAESTRUCTURA: 0, CORR_SEDE: 0,
      CORR_NIVEL: null, CORR_AULA: 0, NUMERO: 1, CANT_NIVELES: 0, CAPACIDAD: null, UBICACION: null, OBSERVACION: null, DISPONIBILIDAD: 'DISPONIBLE',
      ...row, FACULTADES: [...(row.FACULTADES ?? [])] };
    if (this.entidad === 'Instalaciones' && !update && this.categorias.find(x => x.CORR_CATEGORIA === this.draft!.CORR_CATEGORIA)?.REQUIERE_NIVEL) this.draft.CANT_NIVELES = 1;
    if (this.entidad === 'Niveles' && !update) this.draft.NOMBRE = 'Nivel 1';
    this.original = JSON.stringify(this.draft); this.permiteSalir = false; this.actualizarEditor();
  }
  actualizarEditor(): void {
    const d = this.draft; if (!d) return;
    this.sedesEditor = this.sedes.filter(x => x.ACTIVO || x.CORR_SEDE === d.CORR_SEDE);
    this.categoriasEditor = this.categorias.filter(x => x.ACTIVO || x.CORR_CATEGORIA === d.CORR_CATEGORIA);
    this.instalacionesEditor = this.instalaciones.filter(x => x.CORR_SEDE === d.CORR_SEDE && (x.ACTIVO || x.CORR_INFRAESTRUCTURA === d.CORR_INFRAESTRUCTURA));
    this.nivelesEditor = this.niveles.filter(x => x.CORR_INFRAESTRUCTURA === d.CORR_INFRAESTRUCTURA && (x.ACTIVO || x.CORR_NIVEL === d.CORR_NIVEL));
    this.requiereNivel = !!this.instalaciones.find(x => x.CORR_INFRAESTRUCTURA === d.CORR_INFRAESTRUCTURA)?.REQUIERE_NIVEL;
  }
  sedeEditorCambiada(): void { if (this.draft) { this.draft.CORR_FACULTAD = null; this.draft.CORR_INFRAESTRUCTURA = 0; this.draft.CORR_NIVEL = null; this.draft.FACULTADES = []; this.actualizarEditor(); } }
  instalacionEditorCambiada(): void {
    if (!this.draft) return;
    this.draft.CORR_NIVEL = null; this.actualizarEditor();
  }
  numeroCambiado(): void {
    if (this.draft && /^Nivel\s*-?\d*$/.test(this.draft.NOMBRE)) this.draft.NOMBRE = 'Nivel ' + this.draft.NUMERO;
  }
  guardar(): void {
    const d = this.draft; if (!d || this.busy || (this.editando ? !this.permiteEdit : !this.permiteAdd)) return;
    const error = this.service.validar(this.entidad, d);
    if (error || (this.entidad === 'Aulas' && this.requiereNivel && !d.CORR_NIVEL)) {
      this.notifyFx(error ?? 'Seleccione un nivel para el aula.', NotifyType.Warning); return;
    }
    this.busy = true;
    this.service.guardar(this.entidad, d, this.editando).pipe(takeUntil(this.destroy$), finalize(() => this.busy = false))
      .subscribe({ next: r => {
        if (!r.Result) { this.error(r); return; }
        const row = (Array.isArray(r.Data) ? r.Data[0] : r.Data) as InfraFila | undefined;
        this.draft = null; this.permiteSalir = true; this.busy = false;
        this.notifyFx(this.entidad === 'Instalaciones' && row?.CODIGO ? `Instalación guardada. Código: ${row.CODIGO}.` : 'Registro guardado correctamente.', NotifyType.Success);
        this.cargar();
      }, error: e => this.error(e) });
  }
  async cancelar(): Promise<void> {
    if (!this.draft || this.busy) return;
    if (JSON.stringify(this.draft) !== this.original && !await confirm('Se descartarán los cambios sin guardar. ¿Desea continuar?', 'Cancelar edición')) return;
    this.draft = null; this.permiteSalir = true;
  }
  error(error: unknown): void { this.notifyFx(getApiErrorMessage(error), NotifyType.Warning); }
  get tituloListado(): string { return this.entidad === 'Aulas' ? 'Aulas y espacios' : this.entidad === 'Categorias' ? 'Categorías' : this.entidad === 'Niveles' ? 'Niveles · ' + this.nivelInstalacion?.NOMBRE : 'Instalaciones'; }
  get textoNuevo(): string { return this.entidad === 'Aulas' ? 'Nueva aula' : this.entidad === 'Categorias' ? 'Nueva categoría' : this.entidad === 'Niveles' ? 'Nuevo nivel' : 'Nueva instalación'; }
  get tituloEditor(): string { return this.editando ? 'Editar ' + (this.entidad === 'Aulas' ? 'aula' : this.entidad === 'Categorias' ? 'categoría' : this.entidad === 'Niveles' ? 'nivel' : 'instalación') : this.textoNuevo; }
}
