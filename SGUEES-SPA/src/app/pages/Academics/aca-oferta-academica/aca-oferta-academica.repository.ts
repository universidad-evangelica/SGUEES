import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CData } from 'src/app/FxAPI/CData';
import { IResult } from 'src/app/FxAPI/IResult';
import { environment } from 'src/environments/environment';
import { OfertaCatalogoTipo, OfertaEdicion, OfertaFiltro } from './oferta-academica.models';
@Injectable({ providedIn: 'root' })
export class AcaOfertaAcademicaRepository {
 private readonly controller = 'ACA_OFERTA_ACADEMICA';
 constructor(private data: CData) {}
 private filtros(f: OfertaFiltro): { Parameter: string; Value: number }[] { return Object.entries(f).map(([Parameter, Value]) => ({ Parameter, Value })); }
 catalogos(tipo: OfertaCatalogoTipo, f: OfertaFiltro): Observable<IResult> { return this.data.Get(this.controller, 'Catalogos', [{ Parameter: 'tipo', Value: tipo }, ...this.filtros(f)], environment.UrlGENERALAPI); }
 ofertas(f: OfertaFiltro): Observable<IResult> { return this.data.Get(this.controller, 'Ofertas', this.filtros(f), environment.UrlGENERALAPI); }
 detalle(id: number): Observable<IResult> { return this.data.Get(this.controller, 'Detalle', [{ Parameter: 'id', Value: id }], environment.UrlGENERALAPI); }
 guardar(d: OfertaEdicion): Observable<IResult> { return d.CORR_OFERTA ? this.data.Put(d, this.controller, 'Ofertas', [], environment.UrlGENERALAPI) : this.data.Post(d, this.controller, 'Ofertas', environment.UrlGENERALAPI); }
}
