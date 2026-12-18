import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { DxButtonModule, DxDataGridModule, DxSelectBoxModule } from 'devextreme-angular';
import { AcaOfertaAcademicaComponent } from './aca-oferta-academica.component';
@NgModule({ imports: [CommonModule, FormsModule, DxButtonModule, DxDataGridModule, DxSelectBoxModule, RouterModule.forChild([{path:'',component:AcaOfertaAcademicaComponent}])], declarations: [AcaOfertaAcademicaComponent], exports: [RouterModule] })
export class AcaOfertaAcademicaModule {}
