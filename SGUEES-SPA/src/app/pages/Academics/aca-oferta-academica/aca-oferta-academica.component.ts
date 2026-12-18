import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { finalize, forkJoin, of, Subject, takeUntil } from 'rxjs';
import { confirm } from 'devextreme/ui/dialog';
import { CBaseComponent } from 'src/app/FxAPI/CBaseComponent.component';
import { AppInfoService } from 'src/app/shared/services/app-info.service';
import { NotifyType } from 'src/app/shared/models/NotifyType';
import { getApiErrorMessage } from 'src/app/shared/mtto/mtto-api-messages';
import { AcaOfertaAcademicaService } from './aca-oferta-academica.service';
import { OfertaCatalogoTipo, OfertaDetalle, OfertaEdicion, OfertaFiltro, OfertaAcademica, OfertaOpcion, OfertaHorario } from './oferta-academica.models';
@Component({ standalone: false, selector: 'app-aca-oferta-academica', templateUrl: './aca-oferta-academica.component.html', styleUrls: ['./aca-oferta-academica.component.scss'] })
export class AcaOfertaAcademicaComponent extends CBaseComponent implements OnInit, OnDestroy {
 filtro: OfertaFiltro = { SEDE: 0, ANIO: 0, CICLO: 0, FACULTAD: 0, CARRERA: 0, ASIGNATURA: 0 };
 readonly pasos: { campo: keyof OfertaFiltro; tipo: OfertaCatalogoTipo; nombre: string }[] = [
  { campo: 'SEDE', tipo: 'SEDES', nombre: 'Sede' }, { campo: 'ANIO', tipo: 'ANIOS', nombre: 'Año' }, { campo: 'CICLO', tipo: 'PERIODOS', nombre: 'Período' },
  { campo: 'FACULTAD', tipo: 'FACULTADES', nombre: 'Facultad' }, { campo: 'CARRERA', tipo: 'CARRERAS', nombre: 'Carrera' }, { campo: 'ASIGNATURA', tipo: 'ASIGNATURAS', nombre: 'Asignatura' } ];
 opciones: Record<OfertaCatalogoTipo, OfertaOpcion[]> = { SEDES: [], ANIOS: [], PERIODOS: [], FACULTADES: [], CARRERAS: [], ASIGNATURAS: [], AULAS: [], COMPARTIDAS: [], PROFESORES: [] };
 ofertas: OfertaAcademica[] = [];
 ofertasConsultadas = false;
 draft: OfertaEdicion | null = null;
 busy = false;
 tabEditor = 0;
 profesorParaTodos: number | null = null;
 pasoActual = 0;
 asignaturasSeleccionadas: number[] = [];
 readonly etapas = [
  { titulo: 'Período', detalle: 'Sede, año y calendario' },
  { titulo: 'Carrera', detalle: 'Facultad y carrera' },
  { titulo: 'Asignatura', detalle: 'Buscar y seleccionar' }
 ];
 readonly tabs = ['Datos generales', 'Horarios', 'Asignaturas compartidas'];
 readonly dias = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
 private original = '';
 private readonly destroy$ = new Subject<void>();
 constructor(public override appInfoService: AppInfoService, public override router: ActivatedRoute, private service: AcaOfertaAcademicaService) { super(appInfoService, router); }
 ngOnInit(): void { this.catalogo('SEDES'); }
 ngOnDestroy(): void { this.permiteSalir = true; this.destroy$.next(); this.destroy$.complete(); }
 get materia(): OfertaOpcion | undefined { return this.opciones.ASIGNATURAS.find(x => x.ID === this.filtro.ASIGNATURA); }
 get periodo(): OfertaOpcion | undefined { return this.opciones.PERIODOS.find(x => x.ID === this.filtro.CICLO); }
 get editable(): boolean { return !!this.draft && (this.draft.CORR_OFERTA ? this.permiteEdit : this.permiteAdd); }
 get ofertaSeleccionada(): OfertaAcademica | undefined { return this.filtro.ASIGNATURA && this.ofertasConsultadas ? this.ofertas[0] : undefined; }
 get puedeCrear(): boolean { return this.ofertasConsultadas && !this.ofertaSeleccionada && !!this.materia?.CORR_MODALIDAD && !!this.materia?.NOMBRE_MODALIDAD && this.permiteAdd && !this.busy && !this.draft; }
 private catalogo(tipo: OfertaCatalogoTipo, consultarOfertas = false): void {
  this.busy = true;
  const filtro = { ...this.filtro };
  forkJoin({ catalogo: this.service.catalogos(tipo, filtro), ofertas: consultarOfertas ? this.service.ofertas(filtro) : of(null) })
   .pipe(takeUntil(this.destroy$), finalize(() => this.busy = false)).subscribe({ next: r => {
    if (!r.catalogo.Result) { this.error(r.catalogo); return; }
    this.opciones[tipo] = r.catalogo.Data ?? [];
    if (r.ofertas) {
     if (!r.ofertas.Result) { this.error(r.ofertas); return; }
     this.ofertas = r.ofertas.Data ?? []; this.ofertasConsultadas = true;
    }
   }, error: e => this.error(e) });
 }
 cambiar(indice: number): void {
  if (this.busy || this.draft) return;
  this.filtro[this.pasos[indice].campo] ||= 0;
  for (let i = indice + 1; i < this.pasos.length; i++) { this.filtro[this.pasos[i].campo] = 0; this.opciones[this.pasos[i].tipo] = []; }
  this.ofertas = []; this.ofertasConsultadas = false;
  if (indice < 5) this.asignaturasSeleccionadas = [];
  if (indice < 5 && this.filtro[this.pasos[indice].campo]) this.catalogo(this.pasos[indice + 1].tipo, indice >= 2);
  if (indice === 5) this.actualizar();
 }
 irPaso(paso: number): void {
  if (this.busy || this.draft || (paso > 0 && !this.filtro.CICLO) || (paso > 1 && !this.filtro.CARRERA)) return;
  this.pasoActual = paso;
 }
 nombreSeleccion(campo: keyof OfertaFiltro): string {
  const tipo = this.pasos.find(p => p.campo === campo)!.tipo;
  return this.opciones[tipo].find(x => x.ID === this.filtro[campo])?.NOMBRE ?? '';
 }
 seleccionarAsignatura(evento: { selectedRowKeys: number[] }): void {
  if (this.busy || this.draft) return;
  const id = evento.selectedRowKeys[0] ?? 0;
  if (id === this.filtro.ASIGNATURA) return;
  this.filtro.ASIGNATURA = id;
  this.asignaturasSeleccionadas = id ? [id] : [];
  this.cambiar(5);
 }
 actualizar(): void {
  if (this.busy || this.draft || !this.filtro.CICLO) return;
  this.busy = true;
  this.service.ofertas({ ...this.filtro }).pipe(takeUntil(this.destroy$), finalize(() => this.busy = false)).subscribe({ next: r => {
   if (!r.Result) { this.error(r); return; }
   this.ofertas = r.Data ?? []; this.ofertasConsultadas = true;
  }, error: e => this.error(e) });
 }
 nuevo(): void {
  if (!this.puedeCrear || !this.materia || !this.periodo) return;
  const inicio = this.periodo.FECHA_INICIO!.slice(0,10);
  this.abrir({ CORR_OFERTA: 0, CORR_CICLO_ACADEMICO: this.filtro.CICLO, CORR_SEDE: this.filtro.SEDE, CORR_ASIGNATURA: this.filtro.ASIGNATURA,
   CORR_AULA: 0, CUPO: null, FECHA_INICIO: inicio, FECHA_FIN: inicio, ACTIVO: true, VERSION_REGISTRO: null,
   NOMBRE_CARRERA: this.nombreSeleccion('CARRERA'), NOMBRE_ASIGNATURA: this.materia.NOMBRE, NOMBRE_MODALIDAD: this.materia.NOMBRE_MODALIDAD, NOMBRE_ASIGNATURA_COMUN: this.materia.NOMBRE_ASIGNATURA_COMUN, CODIGO_ASIGNATURA_COMUN: this.materia.CODIGO_ASIGNATURA_COMUN, NOMBRE_PERIODO_COMUN: this.materia.NOMBRE_PERIODO_COMUN, DURACION_MESES_COMUN: this.materia.DURACION_MESES_COMUN, ACTIVO_ASIGNATURA_COMUN: this.materia.ACTIVO_ASIGNATURA_COMUN, DURACION_MESES: this.materia.DURACION_MESES,
   HORARIOS: [{ DIA: 1, HORA_INICIO: '08:00', HORA_FIN: '10:00', CORR_AULA: null, CORR_EMPLEADO: null }], COMPARTIDAS: [] });
 }
 ver(g: OfertaAcademica): void {
  if (this.busy || this.draft) return;
  this.busy = true;
  this.service.detalle(g.CORR_OFERTA).pipe(takeUntil(this.destroy$)).subscribe({ next: r => {
   this.busy = false;
   if (!r.Result) { this.error(r); return; }
   const data = r.Data as OfertaDetalle;
   this.abrir({ ...data.Oferta, FECHA_INICIO: data.Oferta.FECHA_INICIO.slice(0,10), FECHA_FIN: data.Oferta.FECHA_FIN.slice(0,10),
    HORARIOS: data.Horarios.map(h => ({ ...h, HORA_INICIO: h.HORA_INICIO.slice(0,5), HORA_FIN: h.HORA_FIN.slice(0,5) })), COMPARTIDAS: data.Compartidas.map(x => x.CORR_ASIGNATURA) });
  }, error: e => { this.busy = false; this.error(e); } });
 }
 private abrir(d: OfertaEdicion): void {
  this.draft = d; this.tabEditor = 0; this.profesorParaTodos = null; this.permiteSalir = false;
  if (!d.CORR_OFERTA) this.proponerFin();
  this.original = JSON.stringify(d);
  const f = { ...this.filtro, SEDE: d.CORR_SEDE, CICLO: d.CORR_CICLO_ACADEMICO, ASIGNATURA: d.CORR_ASIGNATURA };
  // Each request owns its framework connection.
  this.busy = true;
  forkJoin({ aulas: this.service.catalogos('AULAS', f), compartidas: this.service.catalogos('COMPARTIDAS', f), profesores: this.service.catalogos('PROFESORES', f) }).pipe(takeUntil(this.destroy$), finalize(() => this.busy = false)).subscribe({ next: r => {
   const error = Object.values(r).find(x => !x.Result); if (error) { this.error(error); return; }
   this.opciones.AULAS = r.aulas.Data ?? []; this.opciones.COMPARTIDAS = r.compartidas.Data ?? []; this.opciones.PROFESORES = r.profesores.Data ?? [];
   for (const h of d.HORARIOS) if (h.CORR_EMPLEADO && !this.opciones.PROFESORES.some(x => x.ID === h.CORR_EMPLEADO)) this.opciones.PROFESORES.push({ ID: h.CORR_EMPLEADO, NOMBRE: (h.NOMBRE_PROFESOR || 'Empleado ' + h.CORR_EMPLEADO) + ' · No disponible' });
   if (d.CORR_AULA && !this.opciones.AULAS.some(x => x.ID === d.CORR_AULA)) this.opciones.AULAS.push({ ID: d.CORR_AULA, NOMBRE: (d.NOMBRE_AULA ?? 'Aula') + ' · No disponible' });
   for (const h of d.HORARIOS) if (h.CORR_AULA && !this.opciones.AULAS.some(x => x.ID === h.CORR_AULA)) this.opciones.AULAS.push({ ID: h.CORR_AULA, NOMBRE: 'Aula ' + h.CORR_AULA + ' · No disponible' });
   for (const id of d.COMPARTIDAS) if (!this.opciones.COMPARTIDAS.some(x => x.ID === id)) this.opciones.COMPARTIDAS.push({ ID: id, NOMBRE: 'Asignatura ' + id + ' · Vinculación ya no disponible; retire antes de guardar' });
  }, error: e => this.error(e) });
 }
 proponerFin(): void {
  const d = this.draft; if (!d?.FECHA_INICIO || !d.DURACION_MESES) return;
  const [y,m,day] = d.FECHA_INICIO.split('-').map(Number);
  const limite = new Date(y,m - 1 + d.DURACION_MESES,1);
  const ultimo = new Date(limite.getFullYear(),limite.getMonth() + 1,0).getDate();
  limite.setDate(Math.min(day,ultimo)); limite.setDate(limite.getDate() - 1);
  const fin = `${limite.getFullYear()}-${String(limite.getMonth()+1).padStart(2,'0')}-${String(limite.getDate()).padStart(2,'0')}`;
  const finPeriodo = this.periodo?.FECHA_FIN?.slice(0,10);
  d.FECHA_FIN = finPeriodo && finPeriodo < fin ? finPeriodo : fin;
 }
 aulaCambiada(): void { if (this.draft && !this.draft.CORR_OFERTA) this.draft.CUPO = this.opciones.AULAS.find(x => x.ID === this.draft!.CORR_AULA)?.CAPACIDAD ?? null; }
 aulaHorario(horario: OfertaHorario): number | null { return horario.CORR_AULA ?? (this.draft?.CORR_AULA || null); }
 cambiarAulaHorario(horario: OfertaHorario, aula: number | null): void {
  if (this.busy || !this.editable || !this.draft || !aula) return;
  horario.CORR_AULA = aula === this.draft.CORR_AULA ? null : aula;
 }
 agregarHorario(): void { if (this.editable && this.draft && this.draft.HORARIOS.length < 100) this.draft.HORARIOS.push({ DIA: 1, HORA_INICIO: '08:00', HORA_FIN: '10:00', CORR_AULA: null, CORR_EMPLEADO: this.profesorParaTodos }); }
 aplicarProfesorATodos(): void {
  if (!this.editable || this.busy || !this.draft || !this.profesorParaTodos || !this.opciones.PROFESORES.some(x => x.ID === this.profesorParaTodos)) return;
  for (const horario of this.draft.HORARIOS) horario.CORR_EMPLEADO = this.profesorParaTodos;
 }
 quitarHorario(i: number): void { if (this.editable && !this.busy) this.draft?.HORARIOS.splice(i,1); }
 compartir(id: number, marcado: boolean): void { if (!this.editable || !this.draft || this.busy) return; this.draft.COMPARTIDAS = marcado ? [...new Set([...this.draft.COMPARTIDAS,id])] : this.draft.COMPARTIDAS.filter(x => x !== id); }
 guardar(): void {
  const d = this.draft; if (!d || !this.editable || this.busy) return;
  const error = this.service.validar(d); if (error) { this.notifyFx(error,NotifyType.Warning); return; }
  this.busy = true;
  this.service.guardar(d).pipe(takeUntil(this.destroy$),finalize(() => this.busy = false)).subscribe({ next: r => {
   if (!r.Result) { this.error(r); return; }
   this.draft = null; this.permiteSalir = true; this.busy = false;
   this.notifyFx('Oferta guardada correctamente.',NotifyType.Success);this.actualizar();
  }, error: e => this.error(e) });
 }
 async cancelar(): Promise<void> {
  if (!this.draft || this.busy) return;
  if (JSON.stringify(this.draft) !== this.original && !await confirm('Se descartarán los cambios sin guardar. ¿Desea continuar?', 'Cancelar edición')) return;
  this.draft = null; this.permiteSalir = true;
 }
 error(e: unknown): void { this.notifyFx(getApiErrorMessage(e),NotifyType.Warning); }
}
