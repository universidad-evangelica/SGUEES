// Acceso HTTP al API Tipo de Planilla (controller PLA_TIPO_PLANILLA).
import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { IResult } from 'src/app/FxAPI/IResult';
import { IParam } from 'src/app/FxAPI/IParam';
import { CData } from 'src/app/FxAPI/CData';

@Injectable({
	providedIn: 'root',
})
// Qué hace: agrupa las llamadas HTTP al controlador PLA_TIPO_PLANILLA.
export class PlaTipoPlanillaRepository {
	readonly xController = 'PLA_TIPO_PLANILLA';

	constructor(private objData: CData) {}

	// Qué hace: consulta el listado de tipos de planilla.
	// Cómo: GET GetAll al controlador PLA_TIPO_PLANILLA con los filtros recibidos.
	getAll(xWhere: IParam[]): Observable<IResult> {
		return this.objData.Get(this.xController, 'GetAll', xWhere, environment.UrlTALENTOHUMANONAPI);
	}

	// Qué hace: consulta un tipo de planilla puntual.
	// Cómo: GET Get al controlador PLA_TIPO_PLANILLA con la llave en xWhere.
	get(xWhere: IParam[]): Observable<IResult> {
		return this.objData.Get(this.xController, 'Get', xWhere, environment.UrlTALENTOHUMANONAPI);
	}

	// Qué hace: crea un tipo de planilla nuevo.
	// Cómo: POST con el modelo al controlador PLA_TIPO_PLANILLA.
	create(model: any): Observable<IResult> {
		return this.objData.Post(model, this.xController, '', environment.UrlTALENTOHUMANONAPI);
	}

	// Qué hace: actualiza un tipo de planilla existente.
	// Cómo: PUT con el modelo y la llave en xWhere al controlador PLA_TIPO_PLANILLA.
	update(model: any, xWhere: IParam[]): Observable<IResult> {
		return this.objData.Put(model, this.xController, '', xWhere, environment.UrlTALENTOHUMANONAPI);
	}

	// Qué hace: elimina un tipo de planilla.
	// Cómo: DELETE con la llave en xWhere al controlador PLA_TIPO_PLANILLA.
	delete(xWhere: IParam[]): Observable<IResult> {
		return this.objData.Delete(this.xController, '', xWhere, environment.UrlTALENTOHUMANONAPI);
	}
}
