using System.Text.Json;
using System.Text.RegularExpressions;
using eFramework.Core;
using sguees.Models;
using sguees.Repositories;

namespace sguees.Services;

public interface IACA_INFRAESTRUCTURAService
{
    Task<CResult> Catalogos(int empresa);
    Task<CResult> Instalaciones(int empresa, int sede);
    Task<CResult> Niveles(int empresa, int sede);
    Task<CResult> Aulas(int empresa, int sede);
    Task<CResult> GuardarCategoria(InfraCategoria data, bool update, int empresa, string usuario, string estacion);
    Task<CResult> GuardarInstalacion(InfraInstalacion data, bool update, int empresa, string usuario, string estacion);
    Task<CResult> GuardarNivel(InfraNivel data, bool update, int empresa, string usuario, string estacion);
    Task<CResult> GuardarAula(InfraAula data, bool update, int empresa, string usuario, string estacion);
}

public sealed class ACA_INFRAESTRUCTURAService : IACA_INFRAESTRUCTURAService
{
    private readonly IACA_INFRAESTRUCTURARepository repository;
    public ACA_INFRAESTRUCTURAService(IACA_INFRAESTRUCTURARepository repository) { this.repository = repository; }
    private static CResult Error(string message) => new() { ErrorCode = 51000, ErrorMessage = message };
    private static string Trim(string value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    private static bool Codigo(string value) => value != null && Regex.IsMatch(value, "^[A-Z0-9_-]{1,30}$");
    private static bool Nombre(string value) => !string.IsNullOrWhiteSpace(value) && value.Length <= 200;
    private static bool Detalles(string ubicacion, string observacion, string estado) => (ubicacion?.Length ?? 0) <= 250
        && (observacion?.Length ?? 0) <= 1000 && estado is "DISPONIBLE" or "MANTENIMIENTO" or "FUERA_SERVICIO";
    private static CResult Validate(InfraRegistro data, int id, bool update, int empresa, string usuario)
    {
        if (data == null || empresa <= 0 || string.IsNullOrWhiteSpace(usuario)) return Error("La sesión o los datos no son válidos.");
        if (update ? id <= 0 || data.VERSION_REGISTRO?.Length != 8 : id != 0 || data.VERSION_REGISTRO != null)
            return Error("Actualice el registro antes de guardar. Un registro nuevo no debe tener identificador ni versión.");
        data.CORR_EMPRESA = empresa;
        return null;
    }

    public async Task<CResult> Catalogos(int empresa)
    {
        if (empresa <= 0) return Error("La empresa de la sesión no es válida.");
        // El framework utiliza una conexión mutable: se consultan las vistas secuencialmente.
        var categorias = await repository.Categorias(empresa); if (!categorias.Result) return categorias;
        var sedes = await repository.Sedes(empresa); if (!sedes.Result) return sedes;
        var facultades = await repository.Facultades(empresa); if (!facultades.Result) return facultades;
        return new CResult { Result = true, Data = new { Categorias = categorias.Data, Sedes = sedes.Data, Facultades = facultades.Data } };
    }
    public Task<CResult> Instalaciones(int empresa, int sede) => empresa > 0 && sede >= 0 ? repository.Instalaciones(empresa, sede) : Task.FromResult(Error("Empresa o sede no válida."));
    public Task<CResult> Niveles(int empresa, int sede) => empresa > 0 && sede >= 0 ? repository.Niveles(empresa, sede) : Task.FromResult(Error("Empresa o sede no válida."));
    public async Task<CResult> Aulas(int empresa, int sede)
    {
        if (empresa <= 0 || sede < 0) return Error("Empresa o sede no válida.");
        var result = await repository.Aulas(empresa, sede);
        return ParseFacultades(result);
    }
    private static CResult ParseFacultades(CResult result)
    {
        if (!result.Result) return result;
        foreach (var aula in (List<InfraAula>)result.Data)
        {
            using var json = JsonDocument.Parse(aula.FACULTADES_JSON ?? "[]");
            aula.FACULTADES = json.RootElement.EnumerateArray().Select(x => x.GetProperty("CORR_FACULTAD").GetInt32()).ToList();
        }
        return result;
    }
    public Task<CResult> GuardarCategoria(InfraCategoria d, bool update, int empresa, string usuario, string estacion)
    {
        var error = Validate(d, d?.CORR_CATEGORIA ?? 0, update, empresa, usuario); if (error != null) return Task.FromResult(error);
        d.CODIGO = Trim(d.CODIGO)?.ToUpperInvariant(); d.NOMBRE = Trim(d.NOMBRE);
        if (!Codigo(d.CODIGO) || !Nombre(d.NOMBRE)) return Task.FromResult(Error("Indique código y nombre válidos para la categoría."));
        return repository.GuardarCategoria(d, usuario, estacion);
    }
    public Task<CResult> GuardarInstalacion(InfraInstalacion d, bool update, int empresa, string usuario, string estacion)
    {
        var error = Validate(d, d?.CORR_INFRAESTRUCTURA ?? 0, update, empresa, usuario); if (error != null) return Task.FromResult(error);
        d.NOMBRE = Trim(d.NOMBRE); d.UBICACION = Trim(d.UBICACION); d.OBSERVACION = Trim(d.OBSERVACION);
        if (d.CORR_SEDE <= 0 || d.CORR_CATEGORIA <= 0 || d.CORR_FACULTAD <= 0 || !Nombre(d.NOMBRE) || d.CANT_NIVELES is < 0 or > 200 || !Detalles(d.UBICACION, d.OBSERVACION, d.DISPONIBILIDAD))
            return Task.FromResult(Error("Revise sede, categoría, nombre, cantidad de niveles y disponibilidad de la instalación."));
        return repository.GuardarInstalacion(d, usuario, estacion);
    }
    public Task<CResult> GuardarNivel(InfraNivel d, bool update, int empresa, string usuario, string estacion)
    {
        var error = Validate(d, d?.CORR_NIVEL ?? 0, update, empresa, usuario); if (error != null) return Task.FromResult(error);
        d.NOMBRE = Trim(d.NOMBRE);
        if (d.CORR_INFRAESTRUCTURA <= 0 || d.NUMERO is < -20 or > 200 || !Nombre(d.NOMBRE)) return Task.FromResult(Error("Indique instalación, número y nombre válidos para el nivel."));
        return repository.GuardarNivel(d, usuario, estacion);
    }
    public async Task<CResult> GuardarAula(InfraAula d, bool update, int empresa, string usuario, string estacion)
    {
        var error = Validate(d, d?.CORR_AULA ?? 0, update, empresa, usuario); if (error != null) return error;
        d.CODIGO = Trim(d.CODIGO)?.ToUpperInvariant(); d.NOMBRE = Trim(d.NOMBRE); d.UBICACION = Trim(d.UBICACION); d.OBSERVACION = Trim(d.OBSERVACION);
        if (d.CORR_INFRAESTRUCTURA <= 0 || d.CORR_NIVEL <= 0 || !Codigo(d.CODIGO) || !Nombre(d.NOMBRE) || d.CAPACIDAD is < 1 or > 100000
            || !Detalles(d.UBICACION, d.OBSERVACION, d.DISPONIBILIDAD))
            return Error("Revise instalación, nivel, código, nombre, capacidad y disponibilidad del aula.");
        return ParseFacultades(await repository.GuardarAula(d, usuario, estacion));
    }
}
