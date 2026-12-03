import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, Subject } from 'rxjs';
import { take, takeUntil, finalize } from 'rxjs/operators';
import { confirm } from 'devextreme/ui/dialog';
import { CBaseComponent } from 'src/app/FxAPI/CBaseComponent.component';
import { AppInfoService } from 'src/app/shared/services/app-info.service';
import { AcaCiclosService } from '../aca-periodos-academicos/ciclos/aca-ciclos.service';
import { AcaOfertaAdmisionComponent } from '../aca-periodos-academicos/ciclos/aca-oferta-admision.component';
interface OfertaCiclo { CORR_CICLO_ACADEMICO:number; CORR_AREA_ACADEMICA:number; NOMBRE_AREA:string; ANIO:number; NUMERO_PERIODO:number; ESTADO:string; FECHA_INICIO_INSCRIPCION:string; FECHA_FIN_INSCRIPCION:string; }
interface FacultadCiclo { CORR_CICLO_ACADEMICO:number; CORR_SEDE:number; CORR_FACULTAD:number; NOMBRE_FACULTAD:string; }
@Component({ standalone:false,selector:'app-aca-oferta-nuevo-ingreso',templateUrl:'./aca-oferta-nuevo-ingreso.component.html',styleUrls:['./aca-oferta-nuevo-ingreso.component.scss'] })
export class AcaOfertaNuevoIngresoComponent extends CBaseComponent implements OnInit,OnDestroy {
 @ViewChild(AcaOfertaAdmisionComponent) editor?: AcaOfertaAdmisionComponent;
 ciclos:OfertaCiclo[]=[];cicloId=0;ciclo:OfertaCiclo | null=null;
 facultadId=-1;facultades:{id:number;nombre:string}[]=[];
 asociaciones:FacultadCiclo[]=[];
 sedes:{CORR_SEDE:number;NOMBRE_SEDE:string;ACTIVO:boolean}[]=[];
 sedeInicial=0;
 private secuencia=0;
 private readonly destruir=new Subject<void>();
 constructor(public override appInfoService:AppInfoService,public override router:ActivatedRoute,private service:AcaCiclosService){super(appInfoService,router);}
 ngOnInit():void {
  this.loadingVisible=true;
  forkJoin({ciclos:this.service.ciclos(0),facultades:this.service.facultadesOfertaAdmision()})
   .pipe(take(1),takeUntil(this.destruir),finalize(()=>this.loadingVisible=false)).subscribe({
    next:r=>{
     if(!r.ciclos.Result){this.notifyApiResponse(r.ciclos);return;}
     if(!r.facultades.Result){this.notifyApiResponse(r.facultades);return;}
     this.ciclos=r.ciclos.Data ?? [];
     this.asociaciones=r.facultades.Data ?? [];
     const ids=new Set(this.ciclos.map(c=>c.CORR_CICLO_ACADEMICO));
     const facultades=new Map<number,string>();
     this.asociaciones.filter(a=>ids.has(a.CORR_CICLO_ACADEMICO))
      .forEach(a=>facultades.set(a.CORR_FACULTAD,a.NOMBRE_FACULTAD));
     this.facultades=Array.from(facultades,([id,nombre])=>({id,nombre})).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
    },error:e=>this.notifyApiError(e)
   });
 }
 get ciclosVisibles():OfertaCiclo[] {
  if(this.facultadId<0)return [];
  if(!this.facultadId)return this.ciclos;
  const ids=new Set(this.asociaciones.filter(a=>a.CORR_FACULTAD===this.facultadId).map(a=>a.CORR_CICLO_ACADEMICO));
  return this.ciclos.filter(c=>ids.has(c.CORR_CICLO_ACADEMICO));
 }
 ngOnDestroy():void {this.secuencia++;this.destruir.next();this.destruir.complete();}
 override permitirSalir(){this.permiteSalir=!this.editor?.pendiente;return super.permitirSalir();}
 async cambiarFacultad(select:HTMLSelectElement):Promise<void>{
  const id=Number(select.value);
  try {
   if(this.loadingVisible || this.editor?.cargando || id===this.facultadId)return;
   if(id!==0 && !this.facultades.some(f=>f.id===id))return;
   if(this.editor?.pendiente && !await confirm('Se descartarán los cambios sin guardar. ¿Desea cambiar de facultad?','Cambiar facultad'))return;
   this.facultadId=id;this.cicloId=0;this.ciclo=null;this.sedes=[];this.sedeInicial=0;
  } finally {select.value=String(this.facultadId);}
 }
 async seleccionar(select:HTMLSelectElement):Promise<void>{
  const id=Number(select.value);
  try {
   if(this.loadingVisible || this.editor?.cargando || id===this.cicloId)return;
   if(id && !this.ciclosVisibles.some(c=>c.CORR_CICLO_ACADEMICO===id))return;
   if(this.editor?.pendiente && !await confirm('Se descartarán los cambios sin guardar. ¿Desea cambiar de período?','Cambiar período'))return;
   const seq=++this.secuencia;this.cicloId=id;this.ciclo=null;this.sedes=[];this.sedeInicial=0;
   if(!id)return;
   this.loadingVisible=true;
   this.service.detalle(id).pipe(take(1),takeUntil(this.destruir),finalize(()=>{if(seq===this.secuencia)this.loadingVisible=false;})).subscribe({
    next:r=>{
     if(seq!==this.secuencia)return;
     if(r.Result){
      const sedes=r.Data.Sedes ?? [];
      const ids=new Set(this.asociaciones.filter(a=>a.CORR_CICLO_ACADEMICO===id && a.CORR_FACULTAD===this.facultadId).map(a=>a.CORR_SEDE));
      this.sedes=this.facultadId ? sedes.filter((s:{CORR_SEDE:number})=>ids.has(s.CORR_SEDE)) : sedes;
      this.sedeInicial=this.sedes.find(s=>s.ACTIVO)?.CORR_SEDE ?? 0;
      this.ciclo=r.Data.Cabecera;
     }else{this.cicloId=0;this.notifyApiResponse(r);}
    },error:e=>{if(seq===this.secuencia){this.cicloId=0;this.notifyApiError(e);}}
   });
  } finally {select.value=String(this.cicloId);}
 }
}
