import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DxFormComponent } from 'devextreme-angular';
import { confirm } from 'devextreme/ui/dialog';
import { EMPTY, forkJoin, Subject, finalize, switchMap, takeUntil } from 'rxjs';
import { CBaseComponent } from 'src/app/FxAPI/CBaseComponent.component';
import { getApiErrorMessage } from 'src/app/shared/mtto/mtto-api-messages';
import { NotifyType } from 'src/app/shared/models/NotifyType';
import { AppInfoService } from 'src/app/shared/services/app-info.service';
import { AcaPeriodosCursoService } from '../aca-periodos-curso/aca-periodos-curso.service';
import { PeriodoCurso } from '../aca-periodos-curso/models/periodo-curso';
import { AcaAsignaturasComunesService } from './aca-asignaturas-comunes.service';
import { AsociacionAsignaturaComunInput, AsignaturaComun, AsignaturaComunMateria } from './models/asignatura-comun';

@Component({
  standalone: false,
  selector: 'app-aca-asignaturas-comunes',
  templateUrl: './aca-asignaturas-comunes.component.html',
  styleUrls: ['./aca-asignaturas-comunes.component.scss']
})
export class AcaAsignaturasComunesComponent extends CBaseComponent implements OnInit, OnDestroy {
  @ViewChild('formulario') formulario?: DxFormComponent;

  protected override mttoCampoEstado = 'ACTIVO';
  protected override mttoEstadoDescribeField = 'NOMBRE_ASIGNATURA_COMUN';

  readonly columns: any[] = [
    {
      dataField: 'CORR_ASIGNATURA_COMUN',
      sortOrder: 'desc',
      sortIndex: 0,
      visible: false,
      showInColumnChooser: false
    },
    { dataField: 'CODIGO_ASIGNATURA_COMUN', caption: 'Código', minWidth: 110, allowHiding: false },
    { dataField: 'NOMBRE_ASIGNATURA_COMUN', caption: 'Asignatura', minWidth: 200, allowHiding: false },
    { dataField: 'NOMBRE_PERIODO', caption: 'Período', minWidth: 120 },
    { dataField: 'ACTIVO', caption: 'Estado', dataType: 'boolean', minWidth: 90 }
  ];

  rows: AsignaturaComun[] = [];
  draft: AsignaturaComun | null = null;
  periodosDisponibles: PeriodoCurso[] = [];
  materias: AsignaturaComunMateria[] = [];
  materiasAsociadas: AsignaturaComunMateria[] = [];
  facultadesMateria: { id: number; nombre: string }[] = [];
  carrerasMateria: { id: number; facultad: number; nombre: string }[] = [];
  materiasDisponibles: AsignaturaComunMateria[] = [];
  paso = 0;
  filtroFacultadMateria: number | null = null;
  filtroCarreraMateria: number | null = null;
  materiaParaAsociar: number | null = null;
  busy = false;
  catalogosListos = false;
  materiasCargadas = false;
  datosPendientes = false;
  selectedRow: AsignaturaComun | null = null;

  private readonly destroy$ = new Subject<void>();
  private periodos: PeriodoCurso[] = [];

  constructor(
    public override appInfoService: AppInfoService,
    public override router: ActivatedRoute,
    private service: AcaAsignaturasComunesService,
    private periodosService: AcaPeriodosCursoService
  ) {
    super(appInfoService, router);
  }

  ngOnInit(): void { this.cargar(); }

  ngOnDestroy(): void {
    this.permiteSalir = true;
    this.destroy$.next();
    this.destroy$.complete();
  }

  cargar(): void {
    if (this.busy) return;
    this.busy = true;
    forkJoin([
      this.service.getAll(),
      this.periodosService.getAll()
    ]).pipe(takeUntil(this.destroy$), finalize(() => this.busy = false))
      .subscribe({
        next: ([asignaturas, periodos]) => {
          const error = [asignaturas, periodos].find(result => !result.Result);
          if (error) {
            this.error(error);
            return;
          }
          this.rows = this.ordenarPorUltimoRegistro(asignaturas.Data ?? []);
          this.periodos = periodos.Data ?? [];
          this.catalogosListos = true;
        },
        error: e => this.error(e)
      });
  }

  nuevo(): void {
    if (!this.permiteAdd || this.busy || !this.catalogosListos || this.draft) return;
    this.selectedRow = null;
    const hoy = new Date();
    const fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    this.draft = {
      CORR_ASIGNATURA_COMUN: 0,
      CORR_EMPRESA: 0,
      CODIGO_ASIGNATURA_COMUN: '',
      ALIAS: null,
      NOMBRE_ASIGNATURA_COMUN: '',
      FECHA_APERTURA: fecha,
      CORR_PERIODO_CURSO: null,
      ACTIVO: true
    };
    this.limpiarMaterias();
    this.datosPendientes = true;
    this.prepararEditor();
    this.permiteSalir = false;
  }

  editar(row: AsignaturaComun): void {
    if (!this.permiteEdit || this.busy || this.draft) return;
    this.selectedRow = null;
    this.draft = { ...row };
    this.limpiarMaterias();
    this.datosPendientes = false;
    this.prepararEditor();
    this.permiteSalir = false;
    this.cargarMaterias();
  }

  guardar(): void {
    if (!this.draft || this.busy
      || !(this.draft.CORR_ASIGNATURA_COMUN ? this.permiteEdit : this.permiteAdd)) return;
    if (!this.formulario?.instance.validate().isValid) return;

    const data = this.service.normalizar(this.draft);
    const validationError = this.service.validar(data);
    if (validationError) {
      this.notifyFx(validationError, NotifyType.Warning);
      return;
    }

    this.busy = true;
    this.service.guardar(data).pipe(takeUntil(this.destroy$), finalize(() => this.busy = false))
      .subscribe({
        next: r => {
          if (!r.Result) {
            this.error(r);
            return;
          }
          const saved = r.Data as AsignaturaComun;
          this.materiasCargadas = false;
          this.draft = { ...saved };
          this.datosPendientes = false;
          this.rows = this.ordenarPorUltimoRegistro([
            ...this.rows.filter(row => row.CORR_ASIGNATURA_COMUN !== saved.CORR_ASIGNATURA_COMUN),
            saved
          ]);
          this.paso = 0;
          this.prepararEditor();
          this.notifyFx('Asignatura común guardada.', NotifyType.Success);
        },
        error: e => this.error(e)
      });
  }

  cancelar(): void {
    if (this.busy) return;
    this.draft = null;
    this.selectedRow = null;
    this.datosPendientes = false;
    this.limpiarMaterias();
    this.permiteSalir = true;
  }

  seleccionarFila(e: any): void {
    this.selectedRow =
      e?.row?.data ??
      e?.selectedRowsData?.[0] ??
      e?.row ??
      null;
  }

  async desactivarSeleccionada(): Promise<void> {
    if (!this.selectedRow || !this.permiteEdit || this.busy) return;
    const activar = !this.selectedRow.ACTIVO;
    const aceptar = await confirm(
      activar
        ? `¿Desea activar la asignatura común "${this.selectedRow.NOMBRE_ASIGNATURA_COMUN}"?`
        : `¿Desea desactivar la asignatura común "${this.selectedRow.NOMBRE_ASIGNATURA_COMUN}"?`,
      activar ? 'Activar asignatura común' : 'Desactivar asignatura común'
    );
    if (!aceptar) return;

    const data = this.service.normalizar({ ...this.selectedRow, ACTIVO: activar });
    const validationError = this.service.validar(data);
    if (validationError) {
      this.notifyFx(validationError, NotifyType.Warning);
      return;
    }

    this.busy = true;
    this.service.guardar(data).pipe(takeUntil(this.destroy$), finalize(() => this.busy = false))
      .subscribe({
        next: r => {
          if (!r.Result) {
            this.error(r);
            return;
          }
          const updated = r.Data as AsignaturaComun;
          this.rows = this.rows.map(row =>
            row.CORR_ASIGNATURA_COMUN === updated.CORR_ASIGNATURA_COMUN ? updated : row
          );
          this.selectedRow = updated;
          this.notifyFx(
            activar ? 'Asignatura común activada.' : 'Asignatura común desactivada.',
            NotifyType.Success
          );
        },
        error: e => this.error(e)
      });
  }

  marcarDatosPendientes(): void { this.datosPendientes = true; }

  // Qué hace: cambia entre el concepto común y sus variantes curriculares.
  // Cómo lo hace: exige que el concepto exista antes de abrir la pestaña de asociaciones.
  cambiarPaso(paso: number): void {
    if (!this.draft || this.busy || (paso === 1 && !this.draft.CORR_ASIGNATURA_COMUN)) return;
    this.paso = paso;
    if (paso === 1 && !this.materiasCargadas) this.cargarMaterias();
  }

  // Qué hace: carga asignaturas concretas, facultades, carreras y planes para el editor.
  // Cómo lo hace: consulta el recurso del concepto actual y conserva la lista para parchearla al guardar.
  cargarMaterias(): void {
    const id = this.draft?.CORR_ASIGNATURA_COMUN;
    if (!id || this.busy) return;
    this.busy = true;
    this.service.materias(id).pipe(takeUntil(this.destroy$), finalize(() => this.busy = false))
      .subscribe({
        next: r => {
          if (!r.Result) {
            this.materiasCargadas = false;
            this.error(r);
            return;
          }
          if (!Array.isArray(r.Data)) {
            this.materiasCargadas = false;
            this.notifyFx('La respuesta de asignaturas vinculables no tiene el formato esperado.', NotifyType.Warning);
            return;
          }
          this.materias = r.Data as AsignaturaComunMateria[];
          this.materiasCargadas = true;
          this.limpiarFiltrosMateria();
        },
        error: e => {
          this.materiasCargadas = false;
          this.error(e);
        }
      });
  }

  async asociarMateria(): Promise<void> {
    const materia = this.materiasDisponibles.find(row => row.CORR_ASIGNATURA === this.materiaParaAsociar);
    if (!materia) return;
    await this.cambiarAsociacionMateria(materia, true);
  }

  async quitarMateria(materia: AsignaturaComunMateria): Promise<void> {
    await this.cambiarAsociacionMateria(materia, false);
  }

  cambioFacultadMateria(e: { value?: number | null }): void {
    this.filtroFacultadMateria = e.value ?? null;
    this.filtroCarreraMateria = null;
    this.materiaParaAsociar = null;
    this.actualizarOpcionesMateria();
  }

  cambioCarreraMateria(e: { value?: number | null }): void {
    this.filtroCarreraMateria = e.value ?? null;
    this.materiaParaAsociar = null;
    this.actualizarOpcionesMateria();
  }

  get materiaSeleccionadaEtiqueta(): string {
    return this.materiasDisponibles.find(row => row.CORR_ASIGNATURA === this.materiaParaAsociar)
      ?.ETIQUETA ?? '';
  }

  private actualizarOpcionesMateria(): void {
    this.materiasAsociadas = this.materias.filter(row => row.ASOCIADO);
    const carrerasAsociadas = new Set(this.materiasAsociadas.map(row => row.CORR_CARRERA));
    if (this.filtroCarreraMateria && carrerasAsociadas.has(this.filtroCarreraMateria)) {
      this.filtroCarreraMateria = null;
      this.materiaParaAsociar = null;
    }
    const disponibles = this.materias
      .filter(row => row.ACTIVO && !row.ASIGNADA_A_OTRA_COMUN && !row.ASOCIADO
        && !carrerasAsociadas.has(row.CORR_CARRERA));
    const facultades = new Map<number, string>();
    disponibles.forEach(row => facultades.set(row.CORR_FACULTAD, row.NOMBRE_FACULTAD));
    this.facultadesMateria = Array.from(facultades, ([id, nombre]) => ({ id, nombre }));
    this.carrerasMateria = disponibles
      .filter(row => !this.filtroFacultadMateria || row.CORR_FACULTAD === this.filtroFacultadMateria)
      .map(row => ({ id: row.CORR_CARRERA, facultad: row.CORR_FACULTAD, nombre: row.NOMBRE_CARRERA }))
      .filter((row, index, rows) => rows.findIndex(item => item.id === row.id) === index);
    this.materiasDisponibles = disponibles
      .filter(row => (!this.filtroFacultadMateria || row.CORR_FACULTAD === this.filtroFacultadMateria)
        && (!this.filtroCarreraMateria || row.CORR_CARRERA === this.filtroCarreraMateria))
      .map(row => ({
        ...row,
        ETIQUETA: `${row.CODIGO_ASIGNATURA} · ${row.NOMBRE_ASIGNATURA} — ${row.NOMBRE_CARRERA}`
      }));
  }

  private prepararEditor(): void {
    if (!this.draft) return;
    this.periodosDisponibles = this.periodos.filter(p => p.ACTIVO || p.CORR_PERIODO_CURSO === this.draft?.CORR_PERIODO_CURSO);
  }

  // Qué hace: asocia o retira una variante curricular y actualiza las opciones disponibles.
  // Cómo lo hace: guarda el cambio y vuelve a consultar el catálogo para aplicar el nombre de referencia actual.
  private async cambiarAsociacionMateria(materia: AsignaturaComunMateria, asociar: boolean): Promise<void> {
    const asignaturaComun = this.draft?.CORR_ASIGNATURA_COMUN;
    if (!asignaturaComun || !this.permiteEdit || this.busy || !this.materiasCargadas
      || (asociar && (!this.draft?.ACTIVO || !materia.ACTIVO || materia.ASIGNADA_A_OTRA_COMUN))) return;

    if (!asociar && !await confirm(
      `¿Retirar ${materia.CODIGO_ASIGNATURA} de ${this.draft?.NOMBRE_ASIGNATURA_COMUN}?`,
      'Carreras y facultades')) return;

    if (this.draft?.CORR_ASIGNATURA_COMUN !== asignaturaComun || this.busy) return;
    const input: AsociacionAsignaturaComunInput = {
      CORR_ASIGNATURA_COMUN: asignaturaComun,
      CORR_ASIGNATURA: materia.CORR_ASIGNATURA,
      ACTIVO: asociar
    };
    this.busy = true;
    this.service.asociarMateria(input).pipe(
      switchMap(r => {
        if (!r.Result) {
          this.error(r);
          return EMPTY;
        }
        const saved = r.Data as AsignaturaComunMateria | null;
        if (!saved || saved.CORR_ASIGNATURA !== materia.CORR_ASIGNATURA) {
          this.notifyFx('La API no devolvió la asignatura concreta actualizada.', NotifyType.Warning);
          return EMPTY;
        }
        return this.service.materias(asignaturaComun);
      }),
      takeUntil(this.destroy$),
      finalize(() => this.busy = false)
    )
      .subscribe({
        next: r => {
          if (!r.Result) {
            this.materiasCargadas = false;
            this.error(r);
            return;
          }
          if (!Array.isArray(r.Data)) {
            this.materiasCargadas = false;
            this.notifyFx('La respuesta de asignaturas vinculables no tiene el formato esperado.', NotifyType.Warning);
            return;
          }
          this.materias = r.Data as AsignaturaComunMateria[];
          this.materiasCargadas = true;
          this.limpiarFiltrosMateria();
          this.notifyFx(asociar ? 'Asignatura asociada.' : 'Asociación retirada.', NotifyType.Success);
        },
        error: e => {
          this.materiasCargadas = false;
          this.error(e);
        }
      });
  }

  private limpiarMaterias(): void {
    this.materias = [];
    this.materiasCargadas = false;
    this.paso = 0;
    this.limpiarFiltrosMateria();
  }

  private limpiarFiltrosMateria(): void {
    this.filtroFacultadMateria = null;
    this.filtroCarreraMateria = null;
    this.materiaParaAsociar = null;
    this.actualizarOpcionesMateria();
  }

  private ordenarPorUltimoRegistro(rows: AsignaturaComun[]): AsignaturaComun[] {
    return [...rows].sort((a, b) =>
      b.CORR_ASIGNATURA_COMUN - a.CORR_ASIGNATURA_COMUN
    );
  }

  private error(e: unknown): void {
    this.notifyFx(getApiErrorMessage(e), NotifyType.Warning);
  }
}
