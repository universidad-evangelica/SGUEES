using System.Data;
using eFramework.Core;
using eFramework.Data;
using Microsoft.Data.SqlClient;
using sguees.Models;

namespace sguees.Repositories;

public interface IACA_INFRAESTRUCTURARepository
{
    Task<CResult> Categorias(int empresa);
    Task<CResult> Sedes(int empresa);
    Task<CResult> Facultades(int empresa);
    Task<CResult> Instalaciones(int empresa, int sede);
    Task<CResult> Niveles(int empresa, int sede);
    Task<CResult> Aulas(int empresa, int sede);
    Task<CResult> GuardarCategoria(InfraCategoria data, string usuario, string estacion);
    Task<CResult> GuardarInstalacion(InfraInstalacion data, string usuario, string estacion);
    Task<CResult> GuardarNivel(InfraNivel data, string usuario, string estacion);
    Task<CResult> GuardarAula(InfraAula data, string usuario, string estacion);
}

public sealed class ACA_INFRAESTRUCTURARepository : BaseRepository<InfraRegistro>, IACA_INFRAESTRUCTURARepository
{
    private readonly ILogger<ACA_INFRAESTRUCTURARepository> logger;
    public ACA_INFRAESTRUCTURARepository(IConfiguration config, ILogger<ACA_INFRAESTRUCTURARepository> logger)
        : base(config.GetConnectionString("defaultConnection"), config["DbProvider:defaultProvider"]) { this.logger = logger; }

    private static CParameter P(string name, DbType type, object value) => new()
    {
        ParameterName = name, DbType = type, Value = value ?? DBNull.Value,
        Size = type == DbType.Binary ? 8 : type == DbType.Xml ? -1 : 0
    };

    private async Task<CResult> Read<T>(string source, List<CParameter> parameters, bool procedure = false) where T : new()
    {
        try
        {
            using var reader = procedure
                ? await objData.GetDataReader(CommandType.StoredProcedure, source, parameters)
                : await objData.GetDataReader(source, parameters);
            var rows = new List<T>().FromDataReader(reader).ToList();
            return new CResult { Result = true, Data = rows, RowsAffected = rows.Count };
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627)
        { return new CResult { ErrorCode = 51000, ErrorMessage = "Ya existe un registro con ese código, nombre o número en la ubicación seleccionada." }; }
        catch (SqlException ex) when (ex.Number >= 51000 && ex.Number < 51100)
        { return new CResult { ErrorCode = ex.Number, ErrorMessage = ex.Message }; }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error al ejecutar el origen de infraestructura {Origen}", source);
            return new CResult { ErrorCode = -1, ErrorMessage = "No se pudo completar la operación de infraestructura. Consulte el registro de la API." };
        }
        finally { objData.objConnection.Close(); }
    }

    private static List<CParameter> Filters(int empresa, int sede = 0)
    {
        var p = new List<CParameter> { P("CORR_EMPRESA", DbType.Int32, empresa) };
        if (sede > 0) p.Add(P("CORR_SEDE", DbType.Int32, sede));
        return p;
    }

    public Task<CResult> Categorias(int empresa) => Read<InfraCategoria>("V_ACA_INFRA_CATEGORIAS", Filters(empresa));
    public Task<CResult> Sedes(int empresa) => Read<InfraSede>("V_ACA_INFRA_SEDES", Filters(empresa));
    public Task<CResult> Facultades(int empresa) => Read<InfraFacultad>("V_ACA_INFRA_FACULTADES", Filters(empresa));
    public Task<CResult> Instalaciones(int empresa, int sede) => Read<InfraInstalacion>("V_ACA_INFRA_INSTALACIONES", Filters(empresa, sede));
    public Task<CResult> Niveles(int empresa, int sede) => Read<InfraNivel>("V_ACA_INFRA_NIVELES", Filters(empresa, sede));
    public Task<CResult> Aulas(int empresa, int sede) => Read<InfraAula>("V_ACA_AULAS", Filters(empresa, sede));

    private static List<CParameter> Base(InfraRegistro data, int id, string usuario, string estacion) => new()
    {
        P("@EMPRESA", DbType.Int32, data.CORR_EMPRESA), P("@ID", DbType.Int32, id),
        P("@VERSION", DbType.Binary, data.VERSION_REGISTRO), P("@USUARIO", DbType.AnsiString, usuario),
        P("@ESTACION", DbType.AnsiString, estacion), P("@ACTIVO", DbType.Boolean, data.ACTIVO)
    };

    public Task<CResult> GuardarCategoria(InfraCategoria d, string usuario, string estacion)
    {
        var p = Base(d, d.CORR_CATEGORIA, usuario, estacion);
        p.AddRange(new[] { P("@CODIGO", DbType.AnsiString, d.CODIGO), P("@NOMBRE", DbType.String, d.NOMBRE), P("@REQUIERE_NIVEL", DbType.Boolean, d.REQUIERE_NIVEL) });
        return Read<InfraCategoria>("PRAL_MTTO_ACA_INFRA_CATEGORIA", p, true);
    }

    public Task<CResult> GuardarInstalacion(InfraInstalacion d, string usuario, string estacion)
    {
        var p = Base(d, d.CORR_INFRAESTRUCTURA, usuario, estacion);
        p.AddRange(new[] { P("@CORR_SEDE", DbType.Int32, d.CORR_SEDE), P("@CORR_CATEGORIA", DbType.Int32, d.CORR_CATEGORIA),
            P("@CORR_FACULTAD", DbType.Int32, d.CORR_FACULTAD),
            P("@NOMBRE", DbType.String, d.NOMBRE), P("@UBICACION", DbType.String, d.UBICACION), P("@OBSERVACION", DbType.String, d.OBSERVACION),
            P("@CANT_NIVELES", DbType.Int32, d.CANT_NIVELES), P("@DISPONIBILIDAD", DbType.AnsiString, d.DISPONIBILIDAD) });
        return Read<InfraInstalacion>("PRAL_MTTO_ACA_INFRA_INSTALACION", p, true);
    }

    public Task<CResult> GuardarNivel(InfraNivel d, string usuario, string estacion)
    {
        var p = Base(d, d.CORR_NIVEL, usuario, estacion);
        p.AddRange(new[] { P("@CORR_INFRAESTRUCTURA", DbType.Int32, d.CORR_INFRAESTRUCTURA), P("@NUMERO", DbType.Int32, d.NUMERO), P("@NOMBRE", DbType.String, d.NOMBRE) });
        return Read<InfraNivel>("PRAL_MTTO_ACA_INFRA_NIVEL", p, true);
    }

    public Task<CResult> GuardarAula(InfraAula d, string usuario, string estacion)
    {
        var p = Base(d, d.CORR_AULA, usuario, estacion);
        p.AddRange(new[] { P("@CORR_INFRAESTRUCTURA", DbType.Int32, d.CORR_INFRAESTRUCTURA), P("@CORR_NIVEL", DbType.Int32, d.CORR_NIVEL),
            P("@CODIGO", DbType.AnsiString, d.CODIGO), P("@NOMBRE", DbType.String, d.NOMBRE), P("@CAPACIDAD", DbType.Int32, d.CAPACIDAD),
            P("@UBICACION", DbType.String, d.UBICACION), P("@OBSERVACION", DbType.String, d.OBSERVACION),
            P("@DISPONIBILIDAD", DbType.AnsiString, d.DISPONIBILIDAD), P("@FACULTADES", DbType.Xml, null) });
        return Read<InfraAula>("PRAL_MTTO_ACA_AULAS", p, true);
    }
}
