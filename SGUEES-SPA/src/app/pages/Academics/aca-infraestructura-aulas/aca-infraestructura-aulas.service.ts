import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { IResult } from 'src/app/FxAPI/IResult';
import { AcaInfraestructuraRepository } from './aca-infraestructura-aulas.repository';
import { InfraEdicion, InfraEntidad } from './models/infraestructura';

@Injectable({ providedIn: 'root' })
export class AcaInfraestructuraService {
  constructor(private repository: AcaInfraestructuraRepository) { }
  catalogos(): Observable<IResult> { return this.repository.catalogos(); }
  listar(entidad: Exclude<InfraEntidad, 'Categorias'>): Observable<IResult> { return this.repository.listar(entidad); }
  guardar(entidad: InfraEntidad, data: InfraEdicion, update: boolean): Observable<IResult> {
    const normalizado = this.normalizar(data);
    const { CAPACIDAD, ...instalacion } = normalizado;
    return this.repository.guardar(entidad, entidad === 'Instalaciones' ? instalacion : normalizado, update);
  }
  normalizar(data: InfraEdicion): InfraEdicion {
    return { ...data, NOMBRE: data.NOMBRE.trim(), CODIGO: data.CODIGO.trim().toUpperCase(),
      UBICACION: data.UBICACION?.trim() || null, OBSERVACION: data.OBSERVACION?.trim() || null,
      FACULTADES: [...new Set(data.FACULTADES)] };
  }
  validar(entidad: InfraEntidad, d: InfraEdicion): string | null {
    if (!d.NOMBRE.trim() || d.NOMBRE.trim().length > 200) return 'Ingrese el nombre (máximo 200 caracteres).';
    if ((entidad === 'Categorias' || entidad === 'Aulas') && !/^[A-Z0-9_-]{1,30}$/i.test(d.CODIGO.trim()))
      return 'Ingrese un código de hasta 30 caracteres: letras, números, guion o guion bajo.';
    if (entidad === 'Instalaciones' && (!d.CORR_SEDE || !d.CORR_CATEGORIA)) return 'Seleccione sede y categoría.';
    if ((entidad === 'Aulas' || entidad === 'Niveles') && !d.CORR_INFRAESTRUCTURA) return 'Seleccione una instalación.';
    if (entidad === 'Niveles' && (!Number.isInteger(d.NUMERO) || d.NUMERO < -20 || d.NUMERO > 200))
      return 'Ingrese un número de nivel entre -20 y 200. El cero corresponde a planta baja.';
    if (entidad === 'Instalaciones' && (!Number.isInteger(d.CANT_NIVELES) || d.CANT_NIVELES < 0 || d.CANT_NIVELES > 200)) return 'Ingrese una cantidad de niveles entre 0 y 200.';
    if (entidad === 'Aulas' && (d.CAPACIDAD == null)) return 'Ingrese la capacidad del aula.';
    if (entidad === 'Aulas' && d.CAPACIDAD != null
      && (!Number.isInteger(d.CAPACIDAD) || d.CAPACIDAD < 1 || d.CAPACIDAD > 100000)) return 'La capacidad debe ser un número entero entre 1 y 100000.';
    if ((d.UBICACION?.length ?? 0) > 250 || (d.OBSERVACION?.length ?? 0) > 1000) return 'Revise la longitud de ubicación y observaciones.';
    return null;
  }
}
