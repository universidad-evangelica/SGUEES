import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import {
  DxButtonModule,
  DxDataGridModule,
  DxFormModule,
  DxLoadPanelModule,
  DxSelectBoxModule
} from 'devextreme-angular';
import { AcaAsignaturasComunesComponent } from './aca-asignaturas-comunes.component';

@NgModule({
  imports: [
    CommonModule,
    DxButtonModule,
    DxDataGridModule,
    DxFormModule,
    DxLoadPanelModule,
    DxSelectBoxModule,
    RouterModule.forChild([{ path: '', component: AcaAsignaturasComunesComponent }])
  ],
  declarations: [AcaAsignaturasComunesComponent],
  exports: [RouterModule]
})
export class AcaAsignaturasComunesModule { }
