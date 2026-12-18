import { Injectable } from '@angular/core';
import { AcaOfertaAcademicaRepository } from './aca-oferta-academica.repository';
import { OfertaCatalogoTipo, OfertaEdicion, OfertaFiltro } from './oferta-academica.models';
@Injectable({ providedIn: 'root' })
export class AcaOfertaAcademicaService {
 constructor(private repository: AcaOfertaAcademicaRepository) {}
 catalogos(tipo: OfertaCatalogoTipo, f: OfertaFiltro) { return this.repository.catalogos(tipo, f); }
 ofertas(f: OfertaFiltro) { return this.repository.ofertas(f); }
 detalle(id: number) { return this.repository.detalle(id); }
 guardar(d: OfertaEdicion) { return this.repository.guardar({ ...d, HORARIOS: d.HORARIOS.map(h => ({ ...h, HORA_INICIO: h.HORA_INICIO.slice(0,5) + ':00', HORA_FIN: h.HORA_FIN.slice(0,5) + ':00' })), COMPARTIDAS: [...new Set(d.COMPARTIDAS)] }); }
 validar(d: OfertaEdicion): string | null {
  if (!d.CORR_AULA || !d.FECHA_INICIO || !d.FECHA_FIN || d.FECHA_FIN < d.FECHA_INICIO) return 'Seleccione aula y fechas válidas.';
  if (d.CORR_OFERTA && (!Number.isInteger(d.CUPO) || (d.CUPO ?? 0) < 1 || (d.CUPO ?? 0) > 100000)) return 'Ingrese un cupo entero entre 1 y 100000.';
  if (!d.HORARIOS.length || d.HORARIOS.length > 100 || d.HORARIOS.some(h => !Number.isInteger(h.DIA) || h.DIA < 1 || h.DIA > 7 || !/^\d{2}:\d{2}/.test(h.HORA_INICIO) || !/^\d{2}:\d{2}/.test(h.HORA_FIN) || h.HORA_INICIO >= h.HORA_FIN)) return 'Registre días y horas válidos para la oferta.';
  return null;
 }
}
