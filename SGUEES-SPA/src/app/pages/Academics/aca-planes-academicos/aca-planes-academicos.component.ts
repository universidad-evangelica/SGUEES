import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subject, forkJoin } from 'rxjs';
import { take, takeUntil, finalize } from 'rxjs/operators';
import { confirm } from 'devextreme/ui/dialog';
import { CBaseComponent } from 'src/app/FxAPI/CBaseComponent.component';
import { AppInfoService } from 'src/app/shared/services/app-info.service';
import { AcaPlanesAcademicosService, PlanAcademico } from '../aca-carreras/planes/aca-planes-academicos.service';
import { AcaPlanesAcademicosComponent } from '../aca-carreras/planes/aca-planes-academicos.component';
import { CarreraPlan, EstructuraPlan, EstructuraInput, NivelPlan, MateriaPlan, VinculoPlan, PlanListado, CicloCatalogoPlan, CicloCarreraPlan } from './plan-estructura';
@Component({standalone:false,selector:'app-aca-planes-estudio',templateUrl:'./aca-planes-academicos.component.html',styleUrls:['./aca-planes-academicos.component.scss']})
export class AcaPlanesEstudioComponent extends CBaseComponent implements OnInit, OnDestroy {
 @ViewChild(AcaPlanesAcademicosComponent) planesEditor?:AcaPlanesAcademicosComponent;
 carreras:CarreraPlan[]=[];carreraId=0;
 planesListado:PlanListado[]=[];planesVisibles:PlanListado[]=[];
 filtroArea:number|null=null;filtroCiclo:number|null=null;
 areasListado:{id:number;nombre:string}[]=[];
 ciclosListado:CicloCatalogoPlan[]=[];facultadesListado:{id:number;nombre:string}[]=[];
 carrerasListado:CarreraPlan[]=[];carrerasCrear:CarreraPlan[]=[];
 private ciclosCatalogo:CicloCatalogoPlan[]=[];private ciclosCarreras:CicloCarreraPlan[]=[];
 private continuarConMateria=false;
 filtroFacultad:number|null=null;filtroCarrera:number|null=null;filtroVigencia='todos';
 readonly estadosPlan=[{id:'todos',nombre:'Todos'},{id:'vigentes',nombre:'Vigentes'},{id:'no-vigentes',nombre:'No vigentes'}];
 editorCarreraId=0;planCabecera:PlanAcademico|null=null;editorTurno=0;
 nuevoPlanVisible=false;carreraNuevoPlan:number|null=null;
 private solicitudListado=0;
 plan:PlanAcademico|null=null;estructura:EstructuraPlan|null=null;nivelId=0;tab=0;
 busy=false;conflicto=false;mensaje='';
 nivelesVisible=false;nivelFiltro=-1;
 materiasGrid:(MateriaPlan & {NIVEL_ORDEN:number;NOMBRE_NIVEL:string})[]=[];
 nivelDraft:{CORR_NIVEL_PLAN:number;NOMBRE_NIVEL:string;ORDEN:number;ACTIVO:boolean}|null=null;
 materiaDraft:{CORR_ASIGNATURA:number;CORR_NIVEL_PLAN:number;SECUENCIA:number}|null=null;
 tipoCatalogo='CARRERA';catalogoVisible:MateriaPlan[]=[];seleccionCatalogo:number[]=[];
 vinculoDraft=false;vinculoNivel=0;cicloKey='';materiaExistente=false;
 private solicitud=0;
 private readonly destruir=new Subject<void>();
 constructor(public override appInfoService:AppInfoService,public override router:ActivatedRoute,private service:AcaPlanesAcademicosService){super(appInfoService,router);}
 ngOnInit():void {this.actualizarListado();}
 ngOnDestroy():void {this.solicitud++;this.solicitudListado++;this.destruir.next();this.destruir.complete();}
 get planesVigentes(){return this.planesVisibles.filter(p=>p.PLAN_VIGENTE).length;}
 get cicloContexto(){return this.ciclosCatalogo.find(c=>c.CORR_CICLO_ACADEMICO===this.filtroCiclo);}
 private numeroFiltro(value:unknown):number|null {const n=Number(value);return Number.isSafeInteger(n) && n>0 ? n : null;}
 private reconstruirFiltros(nivel: 'todo'|'area'|'ciclo'|'facultad'='todo'):void {
  const areas=new Map(this.carreras.map(c=>[c.CORR_AREA_ACADEMICA,c.NOMBRE_AREA]));
  this.ciclosCatalogo.forEach(c=>areas.set(c.CORR_AREA_ACADEMICA,c.NOMBRE_AREA));
  if(nivel==='todo')this.areasListado=Array.from(areas,([id,nombre])=>({id,nombre}));
  if(nivel==='todo' || nivel==='area')this.ciclosListado=this.ciclosCatalogo.filter(c=>!this.filtroArea || c.CORR_AREA_ACADEMICA===this.filtroArea);
  if(this.filtroCiclo && !this.ciclosListado.some(c=>c.CORR_CICLO_ACADEMICO===this.filtroCiclo))this.filtroCiclo=null;
  const ids=new Set(this.ciclosCarreras.filter(c=>c.CORR_CICLO_ACADEMICO===this.filtroCiclo).map(c=>c.CORR_CARRERA));
  const base=this.carreras.filter(c=>(!this.filtroArea || c.CORR_AREA_ACADEMICA===this.filtroArea) && (!this.filtroCiclo || ids.has(c.CORR_CARRERA)));
  if(nivel!=='facultad')this.facultadesListado=Array.from(new Map(base.map(c=>[c.CORR_FACULTAD,c.NOMBRE_FACULTAD])),([id,nombre])=>({id,nombre})).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
  if(this.filtroFacultad && !this.facultadesListado.some(f=>f.id===this.filtroFacultad))this.filtroFacultad=null;
  this.carrerasListado=base.filter(c=>!this.filtroFacultad || c.CORR_FACULTAD===this.filtroFacultad);
  if(this.filtroCarrera && !this.carrerasListado.some(c=>c.CORR_CARRERA===this.filtroCarrera))this.filtroCarrera=null;
  this.carrerasCrear=this.carrerasListado.filter(c=>c.ACTIVO);
 }
 readonly nombreCiclo=(c:CicloCatalogoPlan):string => c ? `${c.ANIO}-${String(c.NUMERO_PERIODO).padStart(2,'0')} · ${c.NOMBRE_AREA}` : '';
 actualizarListado():void {
  if(this.busy || this.editando || this.planesEditor?.editorVisible)return;
  const seq=++this.solicitudListado;this.loadingVisible=true;
  forkJoin({carreras:this.service.carreras(),planes:this.service.listado(),ciclos:this.service.catalogoCiclos()}).pipe(take(1),takeUntil(this.destruir),finalize(()=>{if(seq===this.solicitudListado)this.loadingVisible=false;})).subscribe({
   next:r=>{if(seq!==this.solicitudListado)return;if(!r.carreras.Result){this.notifyApiResponse(r.carreras);return;}if(!r.planes.Result){this.notifyApiResponse(r.planes);return;}
    if(!r.ciclos.Result){this.notifyApiResponse(r.ciclos);return;}
    this.carreras=r.carreras.Data ?? [];this.planesListado=r.planes.Data ?? [];this.ciclosCatalogo=r.ciclos.Data?.Ciclos ?? [];this.ciclosCarreras=r.ciclos.Data?.Carreras ?? [];this.reconstruirFiltros();this.filtrarListado();
   },error:e=>{if(seq===this.solicitudListado)this.notifyApiError(e);}
  });
 }
 filtrarListado():void {
  const ids=new Set(this.ciclosCarreras.filter(c=>c.CORR_CICLO_ACADEMICO===this.filtroCiclo).map(c=>c.CORR_CARRERA));
  this.planesVisibles=this.planesListado.filter(p=>(!this.filtroArea || p.CORR_AREA_ACADEMICA===this.filtroArea) && (!this.filtroCiclo || ids.has(p.CORR_CARRERA)) && (!this.filtroFacultad || p.CORR_FACULTAD===this.filtroFacultad) && (!this.filtroCarrera || p.CORR_CARRERA===this.filtroCarrera)
   && (this.filtroVigencia==='todos' || p.PLAN_VIGENTE===(this.filtroVigencia==='vigentes')));
 }
 filtrarAreaListado(value:unknown):void {const id=this.numeroFiltro(value);if(id===this.filtroArea)return;this.filtroArea=id;this.filtroCiclo=null;this.filtroFacultad=null;this.filtroCarrera=null;this.reconstruirFiltros('area');this.filtrarListado();}
 filtrarCicloListado(value:unknown):void {const id=this.numeroFiltro(value);if(id===this.filtroCiclo)return;this.filtroCiclo=id;this.filtroFacultad=null;this.filtroCarrera=null;this.reconstruirFiltros('ciclo');this.filtrarListado();}
 filtrarFacultadListado(value:unknown=this.filtroFacultad):void {const id=this.numeroFiltro(value);if(id===this.filtroFacultad)return;this.filtroFacultad=id;this.filtroCarrera=null;this.reconstruirFiltros('facultad');this.filtrarListado();}
 filtrarCarreraListado(value:unknown):void {const id=this.numeroFiltro(value);if(id===this.filtroCarrera)return;this.filtroCarrera=id;this.filtrarListado();}
 filtrarVigenciaListado(value:string):void {this.filtroVigencia=value ?? 'todos';this.filtrarListado();}
 limpiarFiltrosListado():void {this.filtroArea=null;this.filtroCiclo=null;this.filtroFacultad=null;this.filtroCarrera=null;this.filtroVigencia='todos';this.reconstruirFiltros();this.filtrarListado();}
 iniciarNuevoPlan():void {
  if(!this.permiteAdd || this.bloqueado || this.editando)return;
  const carrera=this.carrerasCrear.find(c=>c.CORR_CARRERA===this.filtroCarrera);
  if(carrera){this.abrirEditorCabecera(null,carrera.CORR_CARRERA);return;}
  this.carreraNuevoPlan=null;this.nuevoPlanVisible=true;
 }
 confirmarCarreraNuevoPlan():void {
  if(this.busy || !this.permiteAdd || !this.carrerasCrear.some(c=>c.CORR_CARRERA===this.carreraNuevoPlan))return;
  this.nuevoPlanVisible=false;this.abrirEditorCabecera(null,this.carreraNuevoPlan!);
 }
 abrirDesdeListado(plan:PlanListado):void {
  if(this.bloqueado || this.editando)return;
  this.seleccionarPlan(plan);
 }
 abrirCiclosDesdeListado(plan:PlanListado):void {if(this.bloqueado || this.editando)return;this.seleccionarPlan(plan);this.tab=1;}
 editarCabecera(plan:PlanListado):void {
  if(!this.permiteEdit || this.bloqueado || this.editando)return;
  this.abrirEditorCabecera(plan,plan.CORR_CARRERA);
 }
 private abrirEditorCabecera(plan:PlanAcademico|null,carrera:number):void {
  this.planCabecera=plan ? {...plan} : null;this.editorCarreraId=carrera;this.editorTurno++;
 }
 cabeceraGuardada(plan:PlanAcademico|null):void {if(plan)this.actualizarListado();}
 get editando(){return this.nuevoPlanVisible || !!this.nivelDraft || !!this.materiaDraft || this.vinculoDraft;}
 get bloqueado(){return this.busy || this.loadingVisible || !!this.planesEditor?.cargando || !!this.planesEditor?.editorVisible;}
 get modificable(){return this.permiteEdit && !!this.estructura && !this.bloqueado && !this.conflicto;}
 get motivoBloqueo():string {
  if(!this.permiteEdit)return 'Su usuario tiene permiso de consulta.';
  if(this.estructura?.Cabecera.EN_USO && !this.estructura.Vinculos.some(v=>v.ACTIVO))return 'Este plan tiene prospectos registrados. Para cambiar sus materias cree una nueva versión del plan.';
  if(this.estructura?.Vinculos.some(v=>v.ACTIVO))return 'Retire las vinculaciones activas antes de cambiar las materias. Los ciclos cerrados conservan su historial.';
  return '';
 }
 get estructuraEditable(){return this.modificable && !this.estructura!.Cabecera.EN_USO && !this.estructura!.Vinculos.some(v=>v.ACTIVO);}
 get materias(){return (this.estructura?.Asignaturas ?? []).filter(a=>a.ASOCIADA && (a.CORR_NIVEL_PLAN ?? 0)===this.nivelId).sort((a,b)=>(a.SECUENCIA ?? 0)-(b.SECUENCIA ?? 0));}
 get contextoCarrera(){return this.carreras.find(c=>c.CORR_CARRERA===this.carreraId);}
 get totalAsignaturas(){return this.estructura?.Asignaturas.filter(a=>a.ASOCIADA).length ?? 0;}
 get totalUV(){return this.estructura?.Asignaturas.filter(a=>a.ASOCIADA).reduce((total,a)=>total+a.UNIDADES_VALORATIVAS,0) ?? 0;}
 nombreGrupo(orden:number):string {return this.estructura?.Niveles.find(n=>n.ORDEN===orden)?.NOMBRE_NIVEL ?? 'Sin nivel';}
 filtrarMaterias(value:number):void {
  this.nivelFiltro=Number(value);
  if(this.nivelFiltro>0)this.nivelId=this.nivelFiltro;
  const niveles=new Map((this.estructura?.Niveles ?? []).map(n=>[n.CORR_NIVEL_PLAN,n]));
  this.materiasGrid=(this.estructura?.Asignaturas ?? []).filter(a=>a.ASOCIADA && (this.nivelFiltro===-1 || (a.CORR_NIVEL_PLAN ?? 0)===this.nivelFiltro)).map(a=>({
   ...a,NIVEL_ORDEN:niveles.get(a.CORR_NIVEL_PLAN ?? 0)?.ORDEN ?? 0,NOMBRE_NIVEL:niveles.get(a.CORR_NIVEL_PLAN ?? 0)?.NOMBRE_NIVEL ?? 'Sin nivel'
  })).sort((a,b)=>a.NIVEL_ORDEN-b.NIVEL_ORDEN || (a.SECUENCIA ?? 0)-(b.SECUENCIA ?? 0));
 }
 volverPlanes():void {
  if(this.bloqueado || this.editando || this.nivelesVisible)return;
  this.seleccionarPlan(null);this.tab=0;this.actualizarListado();
 }
 cerrarVentana(e:{cancel:boolean},tipo:'niveles'|'materia'|'vinculo'):void {
  if(tipo==='niveles' && !this.nivelesVisible)return;
  if((tipo==='materia' && !this.materiaDraft) || (tipo==='vinculo' && !this.vinculoDraft))return;
  if(this.busy || (tipo==='niveles' && !!this.nivelDraft)){e.cancel=true;return;}
  if(tipo==='niveles')this.nivelesVisible=false;else this.cancelar();
 }
 proximaSecuencia(nivel:number):number {return Math.max(0,...(this.estructura?.Asignaturas ?? []).filter(a=>a.ASOCIADA && a.CORR_NIVEL_PLAN===nivel).map(a=>a.SECUENCIA ?? 0))+1;}
 cambiarNivelMateria(nivel:number):void {if(this.materiaDraft && !this.materiaExistente)this.materiaDraft.SECUENCIA=this.proximaSecuencia(nivel);}
 get sinNivel(){return (this.estructura?.Asignaturas ?? []).filter(a=>a.ASOCIADA && !a.CORR_NIVEL_PLAN).length;}
 get nivelesActivos(){return this.estructura?.Niveles.filter(n=>n.ACTIVO) ?? [];}
 private materiasCache?:{source:MateriaPlan[]|undefined;actual:number|undefined;rows:MateriaPlan[]};
 actualizarCatalogo(tipo:string=this.tipoCatalogo):void {
  this.tipoCatalogo=tipo;
  this.catalogoVisible=(this.estructura?.Asignaturas ?? []).filter(a=>tipo==='TODAS' || (tipo==='DISPONIBLES' ? a.DISPONIBLE : a.ES_GENERAL || a.DE_ESTA_CARRERA));
 }
 seleccionarMateria(e:{selectedRowsData?:MateriaPlan[];selectedRowKeys?:number[]}):void {
  if(!this.materiaDraft || this.materiaExistente || this.busy)return;
  const a=e.selectedRowsData?.[0];this.materiaDraft.CORR_ASIGNATURA=a?.CORR_ASIGNATURA ?? 0;this.seleccionCatalogo=e.selectedRowKeys ?? [];
  this.mensaje=a && !a.DISPONIBLE ? a.ESTADO_DISPONIBILIDAD : '';
 }
 get materiaGuardable():boolean {return !!this.materiaDraft && !!this.asignaturaSeleccionada && (this.materiaExistente ? this.asignaturaSeleccionada.ASOCIADA : this.asignaturaSeleccionada.DISPONIBLE);}
 get asignaturaSeleccionada():MateriaPlan|undefined {return this.estructura?.Asignaturas.find(a=>a.CORR_ASIGNATURA===this.materiaDraft?.CORR_ASIGNATURA);}
 readonly nombreMateria=(a:MateriaPlan):string => a ? `${a.CODIGO_ASIGNATURA} · ${a.NOMBRE_ASIGNATURA}${a.ES_GENERAL ? ' · General' : ''}` : '';
 get materiasDisponibles(){
  const source=this.estructura?.Asignaturas,actual=undefined;
  if(this.materiasCache && this.materiasCache.source===source && this.materiasCache.actual===actual)return this.materiasCache.rows;
  const rows=source?.filter(a=>a.DISPONIBLE) ?? [];
  this.materiasCache={source,actual,rows};return rows;
 }
 override permitirSalir(){this.permiteSalir=!this.editando && !this.planesEditor?.editorVisible && !this.busy;return super.permitirSalir();}
 seleccionarPlan(plan:PlanAcademico|null):void {
  this.busy=false;this.plan=plan;if(plan)this.carreraId=plan.CORR_CARRERA;this.estructura=null;this.nivelFiltro=-1;this.materiasGrid=[];this.nivelId=0;this.conflicto=false;this.mensaje='';this.solicitud++;
  if(plan)this.cargar();
 }
 cargar(abrirMateria=false):void {
  if(!this.plan || this.editando)return;
  const planId=this.plan.CORR_PLAN_ACADEMICO,seq=++this.solicitud;
  this.busy=true;this.mensaje='';this.estructura=null;
  this.service.estructura(planId).pipe(take(1),takeUntil(this.destruir),finalize(()=>{if(seq===this.solicitud)this.busy=false;})).subscribe({
   next:r=>{
    if(seq!==this.solicitud)return;
    if(!r.Result){this.mensaje=r.ErrorMessage;this.conflicto=r.ErrorCode===51009;return;}
    this.estructura=r.Data as EstructuraPlan;this.conflicto=false;
    if(!this.estructura.Niveles.some(n=>n.CORR_NIVEL_PLAN===this.nivelId))this.nivelId=this.sinNivel?0:(this.nivelesActivos[0]?.CORR_NIVEL_PLAN ?? 0);
    if(this.nivelFiltro>0 && !this.estructura.Niveles.some(n=>n.CORR_NIVEL_PLAN===this.nivelFiltro))this.nivelFiltro=-1;
    this.filtrarMaterias(this.nivelFiltro);this.actualizarCatalogo();
    if(abrirMateria){this.busy=false;this.nuevaMateria();}
   },error:e=>{if(seq===this.solicitud)this.mensaje=e?.error?.ErrorMessage ?? 'No se pudo consultar el plan. Actualice la pantalla.';}
  });
 }
 nuevoNivel():void {
  if(!this.estructuraEditable || this.editando)return;
  this.nivelDraft={CORR_NIVEL_PLAN:0,NOMBRE_NIVEL:'Nivel',ORDEN:Math.max(0,...this.estructura!.Niveles.map(n=>n.ORDEN))+1,ACTIVO:true};
 }
 editarNivel(n:NivelPlan):void {if(this.estructuraEditable && !this.editando)this.nivelDraft={...n};}
 guardarNivel():void {
  if(!this.nivelDraft || !this.estructuraEditable)return;
  const n=this.nivelDraft;
  if(!Number.isInteger(n.ORDEN) || n.ORDEN<=0){this.mensaje='Ingrese un número entero positivo para el nivel.';return;}
  n.NOMBRE_NIVEL=`Nivel ${n.ORDEN}`;
  this.guardar({ACCION:'NIVEL',...n});
 }
 nuevaMateria():void {
  if(!this.estructuraEditable || this.editando)return;
  if(!this.nivelesActivos.length){this.nivelesVisible=true;this.nuevoNivel();this.continuarConMateria=true;this.mensaje='Primero cree el nivel donde agregará la asignatura.';return;}
  this.tipoCatalogo='CARRERA';this.seleccionCatalogo=[];this.actualizarCatalogo();this.mensaje='';
  this.materiaExistente=false;this.materiaDraft={CORR_ASIGNATURA:0,CORR_NIVEL_PLAN:this.nivelId || this.nivelesActivos[0].CORR_NIVEL_PLAN,SECUENCIA:this.proximaSecuencia(this.nivelId || this.nivelesActivos[0].CORR_NIVEL_PLAN)};
 }
 editarMateria(m:MateriaPlan):void {
  if(!this.estructuraEditable || this.editando)return;
  this.materiaExistente=true;this.materiaDraft={CORR_ASIGNATURA:m.CORR_ASIGNATURA,CORR_NIVEL_PLAN:m.CORR_NIVEL_PLAN ?? this.nivelesActivos[0]?.CORR_NIVEL_PLAN ?? 0,SECUENCIA:m.SECUENCIA ?? 1};
 }
 guardarMateria():void {
  if(!this.materiaDraft || !this.estructuraEditable)return;
  const m=this.materiaDraft;
  if(!this.materiaGuardable){this.mensaje=this.asignaturaSeleccionada?.ESTADO_DISPONIBILIDAD ?? 'Seleccione una asignatura disponible para este pénsum.';return;}
  if(!m.CORR_ASIGNATURA || !m.CORR_NIVEL_PLAN || !Number.isInteger(m.SECUENCIA) || m.SECUENCIA<=0){this.mensaje='Seleccione una asignatura, nivel y secuencia entera positiva.';return;}
  this.guardar({ACCION:'MATERIA',ACTIVO:true,...m});
 }
 async retirarMateria(m:MateriaPlan):Promise<void> {
  if(!this.estructuraEditable || this.editando)return;
  const version=this.estructura!.Cabecera.VERSION_CURRICULO;
  if(await confirm('Se retirará la asignatura de este plan. La asignatura y su historial se conservarán.','Retirar asignatura')) {
   if(this.estructuraEditable && this.estructura!.Cabecera.VERSION_CURRICULO===version)this.guardar({ACCION:'MATERIA',ACTIVO:false,CORR_ASIGNATURA:m.CORR_ASIGNATURA});
  }
 }
 nuevoVinculo():void {
  if(!this.modificable || this.editando)return;
  if(!this.estructura!.Cabecera.PLAN_VIGENTE){this.mensaje='Marque el plan como vigente en Editar plan antes de vincularlo a un ciclo académico.';return;}
  if(!this.nivelesActivos.some(n=>n.ASIGNATURAS>0)){this.tab=0;this.mensaje='Agregue al menos una asignatura a un nivel antes de vincularlo con un ciclo académico.';return;}
  this.vinculoDraft=true;this.vinculoNivel=this.nivelId || this.nivelesActivos.find(n=>n.ASIGNATURAS>0)?.CORR_NIVEL_PLAN || 0;const ciclo=this.estructura!.Ciclos.find(c=>c.CORR_CICLO_ACADEMICO===this.filtroCiclo);this.cicloKey=ciclo ? `${ciclo.CORR_CICLO_ACADEMICO}:${ciclo.CORR_SEDE}` : '';
 }
 guardarVinculo():void {
  if(!this.vinculoDraft || !this.modificable)return;
  const [ciclo,sede]=this.cicloKey.split(':').map(Number);
  if(!this.vinculoNivel || !ciclo || !sede){this.mensaje='Seleccione el nivel y el ciclo con su sede.';return;}
  this.guardar({ACCION:'VINCULO',ACTIVO:true,CORR_NIVEL_PLAN:this.vinculoNivel,CORR_CICLO_ACADEMICO:ciclo,CORR_SEDE:sede});
 }
 async retirarVinculo(v:VinculoPlan):Promise<void> {
  if(!this.modificable || this.editando || v.ESTADO==='CERRADO')return;
  const version=this.estructura!.Cabecera.VERSION_CURRICULO;
  if(await confirm('Se retirará la vinculación de este nivel con el ciclo. El historial se conservará.','Retirar vinculación')) {
   if(this.modificable && this.estructura!.Cabecera.VERSION_CURRICULO===version)this.guardar({ACCION:'VINCULO',ACTIVO:false,CORR_NIVEL_PLAN:v.CORR_NIVEL_PLAN,CORR_CICLO_ACADEMICO:v.CORR_CICLO_ACADEMICO,CORR_SEDE:v.CORR_SEDE});
  }
 }
 cancelar():void {if(!this.busy){this.nivelDraft=null;this.materiaDraft=null;this.materiaExistente=false;this.vinculoDraft=false;this.continuarConMateria=false;this.mensaje='';}}
 private guardar(data:Omit<EstructuraInput,'CORR_PLAN_ACADEMICO'|'VERSION'>):void {
  if(!this.estructura || !this.modificable)return;
  const seq=this.solicitud;
  const input:EstructuraInput={...data,CORR_PLAN_ACADEMICO:this.estructura.Cabecera.CORR_PLAN_ACADEMICO,VERSION:this.estructura.Cabecera.VERSION_CURRICULO};
  this.busy=true;this.mensaje='';
  this.service.guardarEstructura(input).pipe(take(1),takeUntil(this.destruir)).subscribe({
   next:r=>{
    if(seq!==this.solicitud)return;
    this.busy=false;
    if(!r.Result){this.mensaje=r.ErrorMessage;this.conflicto=r.ErrorCode===51009;return;}
    const continuar=input.ACCION==='NIVEL' && this.continuarConMateria;this.cancelar();if(continuar)this.nivelesVisible=false;this.cargar(continuar);
   },error:e=>{if(seq===this.solicitud){this.busy=false;this.conflicto=e.status===409;this.mensaje=e?.error?.ErrorMessage ?? 'No se pudo guardar. Actualice para comprobar el estado del plan.';}}
  });
 }
}
