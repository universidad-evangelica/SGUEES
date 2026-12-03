import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CData } from 'src/app/FxAPI/CData';
import { IResult } from 'src/app/FxAPI/IResult';
import { environment } from 'src/environments/environment';
import { AsociacionAsignaturaComunInput, AsignaturaComun } from './models/asignatura-comun';

@Injectable({ providedIn: 'root' })
export class AcaAsignaturasComunesRepository {
  private readonly controller = 'ACA_ASIGNATURAS_COMUNES';
  constructor(private data: CData) { }

  getAll(): Observable<IResult> {
    return this.data.Get(this.controller, 'GetAll', [], environment.UrlGENERALAPI);
  }

  guardar(model: AsignaturaComun): Observable<IResult> {
    return model.CORR_ASIGNATURA_COMUN > 0
      ? this.data.Put(model, this.controller, '', [], environment.UrlGENERALAPI)
      : this.data.Post(model, this.controller, '', environment.UrlGENERALAPI);
  }

  materias(asignaturaComun: number): Observable<IResult> {
    return this.data.Get(this.controller, 'Materias',
      [{ Parameter: 'CORR_ASIGNATURA_COMUN', Value: asignaturaComun }], environment.UrlGENERALAPI);
  }

  asociarMateria(model: AsociacionAsignaturaComunInput): Observable<IResult> {
    return this.data.Put(model, this.controller, 'Materias', [], environment.UrlGENERALAPI);
  }
}
