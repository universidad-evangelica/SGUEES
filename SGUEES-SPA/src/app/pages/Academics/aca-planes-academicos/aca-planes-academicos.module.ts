import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { DxDataGridModule, DxPopupModule, DxSelectBoxModule, DxButtonModule } from 'devextreme-angular';
import { AcaPlanesEstudioComponent } from './aca-planes-academicos.component';
import { AcaPlanesAcademicosComponent } from '../aca-carreras/planes/aca-planes-academicos.component';
@NgModule({imports:[CommonModule,FormsModule,DxDataGridModule,DxPopupModule,DxSelectBoxModule,DxButtonModule,AcaPlanesAcademicosComponent,RouterModule.forChild([{path:'',component:AcaPlanesEstudioComponent}])],declarations:[AcaPlanesEstudioComponent],exports:[RouterModule]})
export class AcaPlanesEstudioModule {}
