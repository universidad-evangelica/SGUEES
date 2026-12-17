import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { DxButtonModule, DxDataGridModule, DxSelectBoxModule } from 'devextreme-angular';
import { AcaInfraestructuraComponent } from './aca-infraestructura-aulas.component';

@NgModule({ imports: [CommonModule, FormsModule, DxButtonModule, DxDataGridModule, DxSelectBoxModule,
  RouterModule.forChild([{ path: '', component: AcaInfraestructuraComponent }])],
declarations: [AcaInfraestructuraComponent], exports: [RouterModule] })
export class AcaInfraestructuraModule { }
