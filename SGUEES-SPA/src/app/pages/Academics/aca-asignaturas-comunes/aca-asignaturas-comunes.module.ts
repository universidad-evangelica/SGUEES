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
import { BarraDataMttoModule } from 'src/app/layouts/barra-data-mtto/barra-data-mtto.component';
import { DataGridMttoModule } from 'src/app/layouts/data-grid-mtto/data-grid-mtto.component';

@NgModule({
  imports: [
    CommonModule,
    DxButtonModule,
    DxDataGridModule,
    DxFormModule,
    DxLoadPanelModule,
    DxSelectBoxModule,
    BarraDataMttoModule,
    DataGridMttoModule,
    RouterModule.forChild([{ path: '', component: AcaAsignaturasComunesComponent }])
  ],
  declarations: [AcaAsignaturasComunesComponent],
  exports: [RouterModule]
})
export class AcaAsignaturasComunesModule { }
