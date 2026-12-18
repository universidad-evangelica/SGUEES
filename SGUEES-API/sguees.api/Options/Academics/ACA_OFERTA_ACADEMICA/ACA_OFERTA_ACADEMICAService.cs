using eFramework.Core;
using sguees.Models;
using sguees.Repositories;
namespace sguees.Services;
public interface IACA_OFERTA_ACADEMICAService
{
    Task<CResult> Catalogos(int empresa, string tipo, OfertaFiltro filtro);
    Task<CResult> Ofertas(int empresa, OfertaFiltro filtro);
    Task<CResult> Detalle(int empresa, int id);
    Task<CResult> Guardar(int empresa, OfertaAcademicaInput data, bool update, string usuario, string estacion);
}
public sealed class ACA_OFERTA_ACADEMICAService : IACA_OFERTA_ACADEMICAService
{
    private readonly IACA_OFERTA_ACADEMICARepository repository;
    public ACA_OFERTA_ACADEMICAService(IACA_OFERTA_ACADEMICARepository repository) { this.repository = repository; }
    private static CResult Error(string mensaje) => new() { ErrorCode = 51000, ErrorMessage = mensaje };
    private static bool FiltroValido(int empresa, OfertaFiltro f) => empresa > 0 && f != null && f.SEDE >= 0 && f.ANIO >= 0 && f.CICLO >= 0 && f.FACULTAD >= 0 && f.CARRERA >= 0 && f.ASIGNATURA >= 0;
    public Task<CResult> Catalogos(int empresa, string tipo, OfertaFiltro f)
    {
        var tipos = new[] { "SEDES", "ANIOS", "PERIODOS", "FACULTADES", "CARRERAS", "ASIGNATURAS", "AULAS", "COMPARTIDAS", "PROFESORES" };
        tipo = tipo?.Trim().ToUpperInvariant();
        return FiltroValido(empresa, f) && tipos.Contains(tipo) ? repository.Catalogos(empresa, tipo, f) : Task.FromResult(Error("Revise el catálogo y sus filtros."));
    }
    public Task<CResult> Ofertas(int empresa, OfertaFiltro f) => FiltroValido(empresa, f) && f.SEDE > 0 && f.CICLO > 0
        ? repository.Ofertas(empresa, f) : Task.FromResult(Error("Seleccione sede y período."));
    public Task<CResult> Detalle(int empresa, int id) => empresa > 0 && id > 0 ? repository.Detalle(empresa, id) : Task.FromResult(Error("Identificador de oferta no válido."));
    public Task<CResult> Guardar(int empresa, OfertaAcademicaInput d, bool update, string usuario, string estacion)
    {
        if (empresa <= 0 || string.IsNullOrWhiteSpace(usuario) || d == null) return Task.FromResult(Error("Sesión o datos no válidos."));
        if (update ? d.CORR_OFERTA <= 0 || d.VERSION_REGISTRO?.Length != 8 : d.CORR_OFERTA != 0 || d.VERSION_REGISTRO != null)
            return Task.FromResult(Error("Actualice la oferta antes de guardar. Una oferta nueva no debe tener identificador ni versión."));
        if (d.CORR_SEDE <= 0 || d.CORR_CICLO_ACADEMICO <= 0 || d.CORR_ASIGNATURA <= 0 || d.CORR_AULA <= 0
            || (update && (d.CUPO == null || d.CUPO < 1 || d.CUPO > 100000)) || d.FECHA_INICIO.Year is < 2000 or > 2100 || d.FECHA_FIN < d.FECHA_INICIO || d.FECHA_FIN.Year > 2101)
            return Task.FromResult(Error("Revise sede, período, asignatura, aula, cupo y fechas."));
        if (d.HORARIOS == null || d.HORARIOS.Count is < 1 or > 100 || d.HORARIOS.Any(h => h == null || h.DIA is < 1 or > 7
            || h.HORA_INICIO < TimeSpan.Zero || h.HORA_FIN >= TimeSpan.FromDays(1) || h.HORA_INICIO >= h.HORA_FIN || h.CORR_AULA <= 0 || h.CORR_EMPLEADO <= 0))
            return Task.FromResult(Error("Registre entre uno y cien horarios con día y horas válidos. El aula puede heredar la de la oferta."));
        if (d.COMPARTIDAS == null || d.COMPARTIDAS.Count > 200 || d.COMPARTIDAS.Any(id => id <= 0 || id == d.CORR_ASIGNATURA))
            return Task.FromResult(Error("Revise las asignaturas que compartirán la oferta."));
        d.COMPARTIDAS = d.COMPARTIDAS.Distinct().ToList();
        return repository.Guardar(empresa, d, usuario, estacion);
    }
}
