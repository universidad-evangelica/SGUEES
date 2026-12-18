using System.Data;
using System.Globalization;
using System.Xml.Linq;
using eFramework.Core;
using eFramework.Data;
using Microsoft.Data.SqlClient;
using sguees.Models;
namespace sguees.Repositories;

public interface IACA_OFERTA_ACADEMICARepository
{
    Task<CResult> Catalogos(int empresa, string tipo, OfertaFiltro filtro);
    Task<CResult> Ofertas(int empresa, OfertaFiltro filtro);
    Task<CResult> Detalle(int empresa, int id);
    Task<CResult> Guardar(int empresa, OfertaAcademicaInput data, string usuario, string estacion);
}
public sealed class ACA_OFERTA_ACADEMICARepository : BaseRepository<OfertaAcademica>, IACA_OFERTA_ACADEMICARepository
{
    private readonly ILogger<ACA_OFERTA_ACADEMICARepository> logger;
    public ACA_OFERTA_ACADEMICARepository(IConfiguration config, ILogger<ACA_OFERTA_ACADEMICARepository> logger)
        : base(config.GetConnectionString("defaultConnection"), config["DbProvider:defaultProvider"]) { this.logger = logger; }
    private static CParameter P(string name, DbType type, object value) => new()
    { ParameterName = name, DbType = type, Value = value ?? DBNull.Value, Size = type == DbType.Binary ? 8 : type == DbType.Xml ? -1 : 0 };
    private static CResult Error(int code, string message) => new() { ErrorCode = code, ErrorMessage = message };
    private async Task<CResult> Read<T>(string source, List<CParameter> parameters, bool procedure = true) where T : new()
    {
        try
        {
            using var reader = procedure ? await objData.GetDataReader(CommandType.StoredProcedure, source, parameters) : await objData.GetDataReader(source, parameters);
            var rows = new List<T>().FromDataReader(reader).ToList();
            return new() { Result = true, Data = rows, RowsAffected = rows.Count };
        }
        catch (SqlException ex) when (ex.Number >= 51000 && ex.Number < 51100) { return Error(ex.Number, ex.Message); }
        catch (Exception ex) { logger.LogError(ex, "Error en oferta académica {Origen}", source); return Error(-1, "No se pudo completar la operación de oferta académica."); }
        finally { objData.objConnection.Close(); }
    }
    public Task<CResult> Catalogos(int empresa, string tipo, OfertaFiltro f) => Read<OfertaCatalogo>("PRAL_DATA_ACA_OFERTA_ACADEMICA_CATALOGOS", new()
    { P("@EMPRESA", DbType.Int32, empresa), P("@TIPO", DbType.AnsiString, tipo), P("@SEDE", DbType.Int32, f.SEDE), P("@ANIO", DbType.Int32, f.ANIO),
      P("@CICLO", DbType.Int32, f.CICLO), P("@FACULTAD", DbType.Int32, f.FACULTAD), P("@CARRERA", DbType.Int32, f.CARRERA), P("@ASIGNATURA", DbType.Int32, f.ASIGNATURA) });
    public Task<CResult> Ofertas(int empresa, OfertaFiltro f) => Read<OfertaAcademica>("PRAL_DATA_ACA_OFERTA_ACADEMICA", new()
    { P("@EMPRESA", DbType.Int32, empresa), P("@SEDE", DbType.Int32, f.SEDE), P("@CICLO", DbType.Int32, f.CICLO), P("@FACULTAD", DbType.Int32, f.FACULTAD), P("@CARRERA", DbType.Int32, f.CARRERA), P("@ASIGNATURA", DbType.Int32, f.ASIGNATURA) });
    private static List<CParameter> FiltroOferta(int empresa, int id) => new() { P("CORR_EMPRESA", DbType.Int32, empresa), P("CORR_OFERTA", DbType.Int32, id) };
    public async Task<CResult> Detalle(int empresa, int id)
    {
        var root = await Read<OfertaAcademica>("V_ACA_OFERTA_ACADEMICA", FiltroOferta(empresa, id), false); if (!root.Result) return root;
        var oferta = ((List<OfertaAcademica>)root.Data).SingleOrDefault(); if (oferta == null) return Error(51000, "No se encontró la oferta en la empresa.");
        var horarios = await Read<OfertaHorario>("V_ACA_OFERTA_ACADEMICA_HORARIOS", FiltroOferta(empresa, id), false); if (!horarios.Result) return horarios;
        var compartidas = await Read<OfertaCompartida>("V_ACA_OFERTA_ACADEMICA_ASIGNATURAS", FiltroOferta(empresa, id), false); if (!compartidas.Result) return compartidas;
        var actual = await Read<OfertaAcademica>("V_ACA_OFERTA_ACADEMICA", FiltroOferta(empresa, id), false); if (!actual.Result) return actual;
        var vigente = ((List<OfertaAcademica>)actual.Data).SingleOrDefault();
        if (vigente == null || !oferta.VERSION_REGISTRO.SequenceEqual(vigente.VERSION_REGISTRO)) return Error(51009, "La oferta cambió durante la consulta. Actualice.");
        return new() { Result = true, Data = new OfertaAcademicaDetalle { Oferta = oferta, Horarios = (List<OfertaHorario>)horarios.Data, Compartidas = (List<OfertaCompartida>)compartidas.Data } };
    }
    public Task<CResult> Guardar(int empresa, OfertaAcademicaInput d, string usuario, string estacion)
    {
        var horarios = new XElement("Horarios", d.HORARIOS.Select((h, i) => new XElement("H", new XAttribute("n", i + 1), new XAttribute("dia", h.DIA),
            new XAttribute("inicio", h.HORA_INICIO.ToString(@"hh\:mm\:ss", CultureInfo.InvariantCulture)), new XAttribute("fin", h.HORA_FIN.ToString(@"hh\:mm\:ss", CultureInfo.InvariantCulture)), new XAttribute("aula", h.CORR_AULA ?? 0), new XAttribute("profesor", h.CORR_EMPLEADO ?? 0))));
        var compartidas = new XElement("Compartidas", d.COMPARTIDAS.Select(id => new XElement("A", new XAttribute("id", id))));
        return Read<OfertaAcademica>("PRAL_MTTO_ACA_OFERTA_ACADEMICA", new()
        { P("@EMPRESA",DbType.Int32,empresa),P("@ID",DbType.Int32,d.CORR_OFERTA),P("@VERSION",DbType.Binary,d.VERSION_REGISTRO),
          P("@SEDE",DbType.Int32,d.CORR_SEDE),P("@CICLO",DbType.Int32,d.CORR_CICLO_ACADEMICO),P("@ASIGNATURA",DbType.Int32,d.CORR_ASIGNATURA),
          P("@AULA",DbType.Int32,d.CORR_AULA),P("@CUPO",DbType.Int32,d.CUPO),P("@INICIO",DbType.Date,d.FECHA_INICIO.Date),P("@FIN",DbType.Date,d.FECHA_FIN.Date),P("@ACTIVO",DbType.Boolean,d.ACTIVO),
          P("@HORARIOS",DbType.Xml,horarios.ToString(SaveOptions.DisableFormatting)),P("@COMPARTIDAS",DbType.Xml,compartidas.ToString(SaveOptions.DisableFormatting)),P("@USUARIO",DbType.AnsiString,usuario),P("@ESTACION",DbType.AnsiString,estacion) });
    }
}
