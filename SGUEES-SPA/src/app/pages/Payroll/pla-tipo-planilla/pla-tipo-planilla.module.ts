// Qué hace: módulo lazy-load del mantenimiento de tipo de planilla.
// Cómo: importa PlaTipoPlanillaRoutingModule con la ruta y declaraciones del componente.
import { NgModule } from '@angular/core';
import { PlaTipoPlanillaRoutingModule } from './pla-tipo-planilla-routing.module';

@NgModule({
	imports: [PlaTipoPlanillaRoutingModule],
})
export class PlaTipoPlanillaModule {}
