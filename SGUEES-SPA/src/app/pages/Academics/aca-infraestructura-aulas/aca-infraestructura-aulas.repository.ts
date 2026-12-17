import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CData } from 'src/app/FxAPI/CData';
import { IResult } from 'src/app/FxAPI/IResult';
import { environment } from 'src/environments/environment';
import { InfraEdicion, InfraEntidad } from './models/infraestructura';

@Injectable({ providedIn: 'root' })
export class AcaInfraestructuraRepository {
  private readonly controller = 'ACA_INFRAESTRUCTURA';
  constructor(private data: CData) { }
  catalogos(): Observable<IResult> { return this.data.Get(this.controller, 'Catalogos', [], environment.UrlGENERALAPI); }
  listar(entidad: Exclude<InfraEntidad, 'Categorias'>, sede = 0): Observable<IResult> {
    return this.data.Get(this.controller, entidad, [{ Parameter: 'CORR_SEDE', Value: sede }], environment.UrlGENERALAPI);
  }
  guardar(entidad: InfraEntidad, data: Omit<InfraEdicion, 'CAPACIDAD'> & { CAPACIDAD?: number | null }, update: boolean): Observable<IResult> {
    return update ? this.data.Put(data, this.controller, entidad, [], environment.UrlGENERALAPI)
      : this.data.Post(data, this.controller, entidad, environment.UrlGENERALAPI);
  }
}
