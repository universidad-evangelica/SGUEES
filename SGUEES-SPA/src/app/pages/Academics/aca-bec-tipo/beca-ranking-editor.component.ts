import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, OnChanges } from '@angular/core';
import { take, finalize } from 'rxjs/operators';
import { DxButtonModule, DxNumberBoxModule, DxSelectBoxModule, DxCheckBoxModule } from 'devextreme-angular';
import { AcaBecTipoService } from './aca-bec-tipo.service';
import { BecaCuestionarioContenido } from './models/beca-formulario';
import { RankingPerfil, RankingCriterio } from './models/beca-ranking';

@Component({selector:'app-beca-ranking-editor',standalone:true,imports:[CommonModule,DxButtonModule,DxNumberBoxModule,DxSelectBoxModule,DxCheckBoxModule],
 templateUrl:'./beca-ranking-editor.component.html',styles:[`
 .acciones{display:flex;justify-content:flex-start;flex-wrap:wrap;gap:10px;margin:16px 0}.campos{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin:16px 0}
 .tabla{max-height:390px;overflow:auto;margin:16px 0}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:10px;border-bottom:1px solid #555;min-width:105px}th{position:sticky;top:0;background:var(--base-bg,#252525);z-index:1}label{display:block;margin-bottom:6px}.error{color:#ef9a9a}.ayuda{line-height:1.6}fieldset{border:1px solid #555;margin:14px 0} `]})
export class BecaRankingEditorComponent implements OnChanges {
 @Input() contenido!:BecaCuestionarioContenido; @Input() puedeEditar=false; @Input() beca=0;
 @Output() pendiente=new EventEmitter<boolean>(); @Output() actualizado=new EventEmitter<void>();
 perfil?:RankingPerfil; original?:RankingPerfil; criterioId=''; editando=false; cargando=false; error=''; mensaje='';
 readonly tratamientos=[{id:'CALCULADO',text:'Calcular puntos'},{id:'VERIFICAR',text:'Verificar con analista'},{id:'NO_CUMPLE',text:'No cumple requisito'}];
 constructor(private service:AcaBecTipoService){}
 ngOnChanges():void {if(!this.editando)this.consultar();}
 get criterio():RankingCriterio|undefined{return this.perfil?.CONFIGURACION.criterios.find(c=>c.codigo===this.criterioId);}
 get total():number{return this.perfil?.CONFIGURACION.grupos.reduce((s,g)=>s+Number(g.maximo||0),0)??0;}
 get bloqueado():boolean{return !this.editando||this.cargando;}
 consultar():void {
  this.cargar(this.beca,this.contenido.VERSION.CORR_FORMULARIO_VERSION);
 }
 cargar(beca:number,version:number):void {
  this.cargando=true;this.error='';
  this.service.rankingPerfil(beca,version).pipe(take(1),finalize(()=>this.cargando=false)).subscribe({next:r=>{
   if(version!==this.contenido.VERSION.CORR_FORMULARIO_VERSION)return;
   if(!r.Result){this.error=r.ErrorMessage;return;}
   this.original=r.Data as RankingPerfil;this.perfil=structuredClone(this.original);
   if(!this.perfil.CONFIGURACION.criterios.some(c=>c.codigo===this.criterioId))this.criterioId=this.perfil.CONFIGURACION.criterios[0]?.codigo??'';
  },error:e=>this.error=this.errorTexto(e)});
 }
 editar():void {if(!this.perfil?.EDITABLE||!this.puedeEditar||this.cargando)return;this.editando=true;this.mensaje='';this.pendiente.emit(true);}
 cancelar():void {if(this.cargando)return;this.perfil=structuredClone(this.original);this.editando=false;this.error='';this.pendiente.emit(false);}
 guardar():void {
  if(!this.editando||this.cargando||!this.perfil)return;
  if(Math.abs(this.total-100)>0.00001){this.error='Los máximos de las secciones deben sumar 100 puntos.';return;}
  this.cargando=true;this.error='';
  this.service.guardarRankingPerfil(this.perfil).pipe(take(1),finalize(()=>this.cargando=false)).subscribe({next:r=>{
   if(!r.Result){this.error=r.ErrorMessage;return;}
   this.editando=false;this.pendiente.emit(false);this.mensaje='Reglas guardadas.';this.actualizado.emit();
  },error:e=>this.error=this.errorTexto(e)});
 }
 agregarRango():void{if(!this.bloqueado)this.criterio?.bandas.push({minimo:0,maximo:0,incluye_min:1,incluye_max:1,puntos:0,estado:'CALCULADO'});}
 quitarRango(i:number):void{if(!this.bloqueado)this.criterio?.bandas.splice(i,1);}
 seccion(id:number):string{return this.contenido.SECCIONES.find(s=>s.CORR_SECCION_BECA===id)?.NOMBRE_SECCION??String(id);}
 opcion(id:number):string{return this.contenido.OPCIONES.find(o=>o.CORR_OPCION_BECA===id)?.TEXTO_OPCION??String(id);}
 pregunta(codigo:string):string{return this.contenido.PREGUNTAS.find(p=>p.CODIGO_PREGUNTA===codigo)?.TEXTO_PREGUNTA??codigo;}
 titulo=(c:RankingCriterio):string=>c?c.fuentes.map(f=>this.pregunta(f)).join(' / ')||'Revisión manual: '+c.codigo:'';
 errorTexto(e:unknown):string{const x=e as {error?:{ErrorMessage?:string};ErrorMessage?:string};return x?.error?.ErrorMessage||x?.ErrorMessage||'No se pudo guardar o consultar. Actualice para verificar los datos.';}
}
