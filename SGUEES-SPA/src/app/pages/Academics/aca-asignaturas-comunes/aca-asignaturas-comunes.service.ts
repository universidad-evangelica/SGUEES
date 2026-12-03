import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { IResult } from 'src/app/FxAPI/IResult';
import { AcaAsignaturasComunesRepository } from './aca-asignaturas-comunes.repository';
import { AsociacionAsignaturaComunInput, AsignaturaComun } from './models/asignatura-comun';

@Injectable({ providedIn: 'root' })
export class AcaAsignaturasComunesService {
  constructor(private repository: AcaAsignaturasComunesRepository) { }

  getAll(): Observable<IResult> { return this.repository.getAll(); }
  guardar(model: AsignaturaComun): Observable<IResult> { return this.repository.guardar(this.normalizar(model)); }
  materias(asignaturaComun: number): Observable<IResult> { return this.repository.materias(asignaturaComun); }
  asociarMateria(model: AsociacionAsignaturaComunInput): Observable<IResult> {
    return this.repository.asociarMateria(model);
  }

  normalizar(model: AsignaturaComun): AsignaturaComun {
    return {
      ...model,
      CODIGO_ASIGNATURA_COMUN: model.CODIGO_ASIGNATURA_COMUN.trim().toUpperCase(),
      ALIAS: model.ALIAS?.trim() || null,
      NOMBRE_ASIGNATURA_COMUN: model.NOMBRE_ASIGNATURA_COMUN.trim()
    };
  }

  validar(model: AsignaturaComun): string | null {
    if (!/^[A-Z0-9_-]{1,30}$/.test(model.CODIGO_ASIGNATURA_COMUN))
      return 'Código: de 1 a 30 caracteres, letras, números, guion o guion bajo, sin espacios.';
    if (!model.NOMBRE_ASIGNATURA_COMUN || model.NOMBRE_ASIGNATURA_COMUN.length > 250)
      return 'Ingrese el nombre de la asignatura (máximo 250 caracteres).';
    if ((model.ALIAS?.length ?? 0) > 60)
      return 'El alias no puede superar 60 caracteres.';
    if (!model.CORR_PERIODO_CURSO || !model.FECHA_APERTURA)
      return 'Seleccione período de curso y fecha de apertura.';
    const uv = model.UNIDADES_VALORATIVAS;
    if (uv == null || !Number.isFinite(uv) || uv < 0 || uv > 9999.99
      || Math.abs(uv * 100 - Math.round(uv * 100)) > 0.000001)
      return 'Ingrese UV entre 0 y 9999.99 con máximo dos decimales. El cero es válido; el campo vacío no.';
    return null;
  }
}
