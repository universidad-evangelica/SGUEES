// Acceso HTTP a los rangos de la tabla de renta (controller PLA_TABLA_RENTA_DETA).
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CData } from 'src/app/FxAPI/CData';
import { IResult } from 'src/app/FxAPI/IResult';
import { environment } from 'src/environments/environment';

@Injectable({ providedIn: 'root' })
export class PlaTablaRentaDetaRepository {
	readonly xController = 'PLA_TABLA_RENTA_DETA';

	constructor(private objData: CData) {}

	getAll(corrTabla: number): Observable<IResult> {
		return this.objData.Get(
			this.xController,
			'GetAll',
			[{ Parameter: 'CORR_TABLA', Value: corrTabla ?? 0 }],
			environment.UrlTALENTOHUMANONAPI
		);
	}

	create(row: any): Observable<IResult> {
		return this.objData.Post(this.body(row), this.xController, '', environment.UrlTALENTOHUMANONAPI);
	}

	update(row: any): Observable<IResult> {
		return this.objData.Put(
			this.body(row),
			this.xController,
			'',
			[
				{ Parameter: 'CORR_TABLA', Value: row?.CORR_TABLA ?? 0 },
				{ Parameter: 'CORR_RANGO', Value: row?.CORR_RANGO ?? 0 },
			],
			environment.UrlTALENTOHUMANONAPI
		);
	}

	delete(corrTabla: number, corrRango: number): Observable<IResult> {
		return this.objData.Delete(
			this.xController,
			'',
			[
				{ Parameter: 'CORR_TABLA', Value: corrTabla ?? 0 },
				{ Parameter: 'CORR_RANGO', Value: corrRango ?? 0 },
			],
			environment.UrlTALENTOHUMANONAPI
		);
	}

	private body(row: any): any {
		return {
			CORR_TABLA: Number(row?.CORR_TABLA) > 0 ? Number(row.CORR_TABLA) : 0,
			CORR_RANGO: Number(row?.CORR_RANGO) > 0 ? Number(row.CORR_RANGO) : 0,
			MONTO_INICIAL: this.numero(row?.MONTO_INICIAL),
			MONTO_FINAL: this.numero(row?.MONTO_FINAL),
			MONTO_RETENCION: this.numero(row?.MONTO_RETENCION),
			POR_RETENCION: this.numero(row?.POR_RETENCION),
			MONTO_EXCEDENTE: this.numero(row?.MONTO_EXCEDENTE),
		};
	}

	private numero(valor: any): number {
		if (valor == null || valor === '' || Number.isNaN(Number(valor))) {
			return 0;
		}
		return Number(valor);
	}
}
