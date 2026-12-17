import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, TemplateRef } from '@angular/core';
import { take, finalize } from 'rxjs/operators';
import { DxButtonModule,DxNumberBoxModule,DxSelectBoxModule,DxTextAreaModule } from 'devextreme-angular';
import { AcaProspectoBecaService } from './aca-prospecto-beca/aca-prospecto-beca.service';
import { RankingRevisionFila,RankingRevisionCambio } from './aca-prospecto-beca/models/beca-ranking-revision';
import { AcaProspectoBecaRespuesta } from './aca-prospecto-beca-respuesta/models/aca-prospecto-beca-respuesta';
import { AcaProspectoBecaArchivo } from './aca-prospecto-beca-archivo/models/aca-prospecto-beca-archivo';
interface EvidenciaPregunta {
 CORR_PREGUNTA_BECA:number; CODIGO_PREGUNTA:string; PREGUNTA:string;
 CORR_PREGUNTA_DOCUMENTO:number|null; PREGUNTA_DOCUMENTO:string|null;
 DOCUMENTO_VINCULADO:boolean; DOCUMENTO_SOLICITADO:boolean;
}
interface ConfirmacionPregunta extends EvidenciaPregunta {respuestas:string[];documentos:AcaProspectoBecaArchivo[];}
@Component({selector:'app-beca-ranking-revision',standalone:true,imports:[CommonModule,DxButtonModule,DxNumberBoxModule,DxSelectBoxModule,DxTextAreaModule],
 templateUrl:'./beca-ranking-revision.component.html',styles:[`.acciones{display:flex;justify-content:flex-start;flex-wrap:wrap;gap:10px;margin:16px 0}label{display:block;margin:14px 0 6px}.error{color:#ef9a9a}.resumen{display:flex;flex-wrap:wrap;gap:24px;margin:16px 0}.confirmacion{border:1px solid var(--border-color,#555);border-radius:8px;padding:18px;margin:16px 0}.confirmacion h4{font-size:16px;line-height:1.5;margin:0 0 12px}.confirmacion p{overflow-wrap:anywhere}.respuesta{white-space:pre-wrap;margin:8px 0 18px}.documento{padding-top:12px;border-top:1px solid var(--border-color,#555)}.revision-abierta{padding:12px 16px;border:1px solid var(--border-color,#777);border-left-width:4px;border-radius:8px}.revision-abierta p{margin:0}.revision-abierta .acciones{margin:10px 0 0}.aviso-cumplimiento{display:flex;align-items:flex-start;gap:12px;margin:12px 0;padding:12px 16px;border:1px solid #edb951;border-left-width:6px;border-radius:8px;background:#342a15;color:#ffe2a0}.aviso-cumplimiento strong{display:block;font-size:18px;line-height:1.3}.aviso-cumplimiento p{margin:4px 0;font-size:13px;line-height:1.4}.aviso-cumplimiento small{display:block;font-size:12px;line-height:1.4}.aviso-icono{flex-shrink:0;font-size:24px;font-weight:bold;line-height:1}.aviso-cumple{background:#142e23;border-color:#62d89d;color:#b9f6d4}.aviso-no-cumple{background:#381e22;border-color:#ff8f96;color:#ffd1d5}.sin-vinculo{padding:16px;border:1px dashed var(--border-color,#777);border-radius:8px}`]})
export class BecaRankingRevisionComponent implements OnChanges {
 @Input() cuestionario?:TemplateRef<{revision:BecaRankingRevisionComponent;editor:TemplateRef<unknown>}>;
 @Input() solicitud=0;@Input() puedeEditar=false;@Input() bloqueado=false;
 @Input() respuestas:AcaProspectoBecaRespuesta[]=[];@Input() archivos:AcaProspectoBecaArchivo[]=[];@Input() contextoCargando=false;
 @Output() abrirArchivo=new EventEmitter<AcaProspectoBecaArchivo>();
 @Output() actualizarContexto=new EventEmitter<void>();
 @Output() actualizado=new EventEmitter<RankingRevisionFila>();@Output() pendiente=new EventEmitter<boolean>();
 filas:RankingRevisionFila[]=[];seleccion?:RankingRevisionFila;datos?:RankingRevisionCambio;cargando=false;error='';mensaje='';
 sinPregunta:RankingRevisionFila[]=[];
 estadoCumplimiento:'cumple'|'no-cumple'|'pendiente'='pendiente';
 private revisionesPorPregunta=new Map<number,RankingRevisionFila[]>();
 private readonly sinRevisiones:RankingRevisionFila[]=[];
 private revisionHabilitada=false;
 private contextoConfirmaciones?:{
  solicitud:number;seleccion:RankingRevisionFila|undefined;evidencias:string|null|undefined;
  respuestas:AcaProspectoBecaRespuesta[];archivos:AcaProspectoBecaArchivo[];resultado:ConfirmacionPregunta[];
 };
 readonly decisiones=[{id:true,text:'Cumple'},{id:false,text:'No cumple'}];
 constructor(private service:AcaProspectoBecaService){}
 ngOnChanges(cambios:SimpleChanges):void {
  if(cambios['solicitud']){this.revisionHabilitada=this.puedeEditar;this.datos=undefined;this.seleccion=undefined;this.pendiente.emit(false);this.consultar();}
  else {
   if(cambios['respuestas'])this.indexarRevisiones();
   if(cambios['puedeEditar']&&this.puedeEditar&&!this.revisionHabilitada){this.revisionHabilitada=true;this.consultar();}
  }
 }
 revisionesPregunta(id:number):RankingRevisionFila[]{return this.revisionesPorPregunta.get(id)??this.sinRevisiones;}
 trackRevision(_indice:number,f:RankingRevisionFila):string{return f.CLAVE;}
 private indexarRevisiones():void {
  const preguntas=new Set(this.respuestas.filter(r=>r.CORR_PROSPECTO_BECA===this.solicitud&&r.TIPO_RESPUESTA!=='DOCUMENTO').map(r=>r.CORR_PREGUNTA_BECA));
  const indice=new Map<number,RankingRevisionFila[]>(),sinPregunta:RankingRevisionFila[]=[];
  for(const f of this.filas){
   const evidencias=this.listaJson(f.EVIDENCIAS_JSON);
   const ancla=evidencias.find((e):e is EvidenciaPregunta=>typeof e==='object'&&e!==null&&'CORR_PREGUNTA_BECA' in e&&typeof e.CORR_PREGUNTA_BECA==='number'&&preguntas.has(e.CORR_PREGUNTA_BECA));
   if(ancla){const grupo=indice.get(ancla.CORR_PREGUNTA_BECA)??[];grupo.push(f);indice.set(ancla.CORR_PREGUNTA_BECA,grupo);}
   else if(f.TIPO==='REQUISITO'||f.ESTADO!=='NO_APLICA')sinPregunta.push(f);
  }
  this.revisionesPorPregunta=indice;this.sinPregunta=sinPregunta;
 }
 private recibirFilas(filas:RankingRevisionFila[]):void {
  this.filas=filas;
  const resumen=filas[0];
  this.estadoCumplimiento=resumen?.ESTADO_REQUISITOS==='NO_CUMPLE'?'no-cumple':
   resumen?.ESTADO_REQUISITOS==='CUMPLE'&&resumen.PUNTAJE_FINAL!=null&&
   !filas.some(f=>f.ESTADO.startsWith('PENDIENTE'))?'cumple':'pendiente';
  this.indexarRevisiones();
 }
 private listaJson(valor:string|null|undefined):unknown[] {
  if(!valor)return [];
  try{const lista:unknown=JSON.parse(valor);return Array.isArray(lista)?lista:[];}catch{return [];}
 }
 get confirmaciones():ConfirmacionPregunta[] {
  const previo=this.contextoConfirmaciones;
  if(previo&&previo.solicitud===this.solicitud&&previo.seleccion===this.seleccion&&previo.evidencias===this.seleccion?.EVIDENCIAS_JSON&&previo.respuestas===this.respuestas&&previo.archivos===this.archivos)return previo.resultado;
  const evidencias=this.listaJson(this.seleccion?.EVIDENCIAS_JSON).filter((x):x is EvidenciaPregunta=>typeof x==='object'&&x!==null&&'CORR_PREGUNTA_BECA' in x&&typeof x.CORR_PREGUNTA_BECA==='number'&&'PREGUNTA' in x&&typeof x.PREGUNTA==='string');
  const resultado=evidencias.map(e=>{
   const respuestas=[...new Set(this.respuestas.filter(r=>r.CORR_PROSPECTO_BECA===this.solicitud&&r.CORR_PREGUNTA_BECA===e.CORR_PREGUNTA_BECA&&r.CORR_RESPUESTA_BECA>0&&r.RESPUESTA!==null&&r.RESPUESTA!==undefined&&String(r.RESPUESTA).trim()).map(r=>String(r.RESPUESTA)))];
   const documentos=e.DOCUMENTO_SOLICITADO?this.archivos.filter(a=>a.CORR_PROSPECTO_BECA===this.solicitud&&a.CORR_PREGUNTA_BECA===e.CORR_PREGUNTA_DOCUMENTO&&a.CORR_RESPUESTA_BECA>0&&!!a.ARCHIVO_NOMBRE):[];
   return {...e,respuestas,documentos};
  });
  this.contextoConfirmaciones={solicitud:this.solicitud,seleccion:this.seleccion,evidencias:this.seleccion?.EVIDENCIAS_JSON,respuestas:this.respuestas,archivos:this.archivos,resultado};
  return resultado;
 }
 trackConfirmacion(_indice:number,c:ConfirmacionPregunta):number{return c.CORR_PREGUNTA_BECA;}
 trackDocumento(_indice:number,a:AcaProspectoBecaArchivo):number{return a.CORR_RESPUESTA_BECA;}
 abrirDocumento(a:AcaProspectoBecaArchivo):void {
  if(a.CORR_PROSPECTO_BECA===this.solicitud&&this.confirmaciones.some(c=>c.documentos.some(d=>d.CORR_RESPUESTA_BECA===a.CORR_RESPUESTA_BECA)))this.abrirArchivo.emit(a);
 }
 consultar():void {
  const id=this.solicitud;if(!id)return;this.error='';this.cargando=true;this.recibirFilas([]);
  this.service.rankingRevision(id).pipe(take(1),finalize(()=>this.cargando=false)).subscribe({next:r=>{if(id!==this.solicitud)return;if(!r.Result){this.error=r.ErrorMessage;return;}this.recibirFilas(r.Data??[]);},error:e=>this.error=this.errorTexto(e)});
 }
 actualizar():void {if(this.datos||this.cargando)return;this.consultar();this.actualizarContexto.emit();}
 revisar(f:RankingRevisionFila):void {
  if(!this.puedeEditar||!f.REVISABLE||this.cargando||this.bloqueado)return;
  this.seleccion=f;this.datos={CORR_PROSPECTO_BECA:f.CORR_PROSPECTO_BECA,CODIGO_CRITERIO:f.CODIGO_CRITERIO,CORR_BECA_REQUISITO:f.CORR_BECA_REQUISITO,
   CUMPLE:null,PUNTOS:null,OBSERVACION:'',VERSION_CONFIGURACION:f.VERSION_CONFIGURACION,VERSION_REVISION:f.VERSION_REVISION,VERSION_SOLICITUD:f.VERSION_SOLICITUD,HUELLA_RESPUESTAS:f.HUELLA_RESPUESTAS};
  this.error='';this.mensaje='';this.pendiente.emit(true);
 }
 cancelar():void{if(this.cargando)return;this.datos=undefined;this.seleccion=undefined;this.error='';this.pendiente.emit(false);}
 guardar():void {
  const d=this.datos,s=this.seleccion;if(!d||!s||this.cargando)return;
  if(d.CUMPLE===null||!d.OBSERVACION?.trim()||d.OBSERVACION.length>1000){this.error='Seleccione la decisión y escriba su justificación.';return;}
  if(s.TIPO==='REQUISITO')d.PUNTOS=null;
  else if(d.CUMPLE===false)d.PUNTOS=0;
  else if(d.PUNTOS===null)d.PUNTOS=s.PUNTOS;
  if(s.TIPO==='CRITERIO'&&d.CUMPLE===true&&(d.PUNTOS===null||d.PUNTOS<0||d.PUNTOS>s.MAXIMO)){this.error='Indique los puntos dentro del máximo del criterio. No se asignan automáticamente.';return;}
  this.cargando=true;this.error='';
  this.service.revisarRanking(d).pipe(take(1),finalize(()=>this.cargando=false)).subscribe({next:r=>{
   if(!r.Result){this.error=r.ErrorMessage;return;}
   this.datos=undefined;this.seleccion=undefined;this.pendiente.emit(false);this.mensaje='Revisión registrada. La evaluación se recalculó.';
   this.service.rankingRevision(this.solicitud).pipe(take(1)).subscribe({next:r2=>{if(!r2.Result){this.error=r2.ErrorMessage;return;}this.recibirFilas(r2.Data??[]);if(this.filas[0])this.actualizado.emit(this.filas[0]);},error:e=>this.error=this.errorTexto(e)});
  },error:e=>this.error=this.errorTexto(e)});
 }
 errorTexto(e:unknown):string{const x=e as {error?:{ErrorMessage?:string};ErrorMessage?:string};return x?.error?.ErrorMessage||x?.ErrorMessage||'No se pudo completar la operación. Actualice la evaluación para verificar su estado.';}
}
