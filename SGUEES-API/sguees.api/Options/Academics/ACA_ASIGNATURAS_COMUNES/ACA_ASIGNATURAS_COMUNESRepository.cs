using System.Data;
using eFramework.Core;
using eFramework.Data;
using Microsoft.Extensions.Configuration;
using sguees.Models;

namespace sguees.Repositories
{
    public class ACA_ASIGNATURAS_COMUNESRepository : BaseRepository<ACA_ASIGNATURAS_COMUNESTable>, IACA_ASIGNATURAS_COMUNESRepository
    {
        public ACA_ASIGNATURAS_COMUNESRepository(IConfiguration config)
            : base(config.GetConnectionString("defaultConnection"), config["DbProvider:defaultProvider"]) { }

        private static CResult Error(string message) => new() { Result = false, ErrorCode = 51000, ErrorMessage = message };
        private static CParameter P(string name, DbType type, object value)
            => new() { ParameterName = name, DbType = type, Value = value ?? DBNull.Value, Size = type == DbType.Binary ? 8 : 0 };

        private async Task<CResult> Read<T>(string source, List<CParameter> parameters, bool procedure = false) where T : new()
        {
            try
            {
                using var reader = procedure
                    ? await objData.GetDataReader(CommandType.StoredProcedure, source, parameters)
                    : await objData.GetDataReader(source, parameters);
                var rows = new List<T>().FromDataReader(reader).ToList();
                return new() { Result = true, Data = rows, RowsAffected = rows.Count };
            }
            catch (Exception ex) { return Error(ex.Message); }
            finally { objData.objConnection.Close(); }
        }

        public Task<CResult> GetAllAsync(int empresa, int asignaturaComun = 0)
        {
            var parameters = new List<CParameter> { P("CORR_EMPRESA", DbType.Int32, empresa) };
            if (asignaturaComun > 0) parameters.Add(P("CORR_ASIGNATURA_COMUN", DbType.Int32, asignaturaComun));
            return Read<ACA_ASIGNATURAS_COMUNESView>("V_ACA_ASIGNATURAS_COMUNES", parameters);
        }

        public async Task<CResult> GuardarAsync(ACA_ASIGNATURAS_COMUNESTable data, string user, string station)
        {
            try
            {
                var id = P("@ID", DbType.Int32, data.CORR_ASIGNATURA_COMUN);
                id.Direction = ParameterDirection.InputOutput;
                await objData.ExecCmd(CommandType.StoredProcedure, "PRAL_MTTO_ACA_ASIGNATURAS_COMUNES", true, new List<CParameter>
                {
                    P("@CORR_EMPRESA", DbType.Int32, data.CORR_EMPRESA),
                    id,
                    P("@CODIGO_ASIGNATURA_COMUN", DbType.AnsiString, data.CODIGO_ASIGNATURA_COMUN),
                    P("@ALIAS", DbType.String, data.ALIAS),
                    P("@NOMBRE_ASIGNATURA_COMUN", DbType.String, data.NOMBRE_ASIGNATURA_COMUN),
                    P("@UNIDADES_VALORATIVAS", DbType.Decimal, data.UNIDADES_VALORATIVAS),
                    P("@FECHA_APERTURA", DbType.Date, data.FECHA_APERTURA),
                    P("@CORR_PERIODO_CURSO", DbType.Int32, data.CORR_PERIODO_CURSO),
                    P("@CORR_TIPO_PRACTICA", DbType.Int32, data.CORR_TIPO_PRACTICA),
                    P("@ACTIVO", DbType.Boolean, data.ACTIVO),
                    P("@USUARIO", DbType.AnsiString, user),
                    P("@ESTACION", DbType.AnsiString, station)
                });

                data.CORR_ASIGNATURA_COMUN = Convert.ToInt32(objData.objCommand.Parameters["@ID"].Value);
                var idGuardado = data.CORR_ASIGNATURA_COMUN;
                objData.objConnection.Close();

                var saved = await GetAllAsync(data.CORR_EMPRESA, idGuardado);
                if (!saved.Result) return saved;
                var row = (saved.Data as List<ACA_ASIGNATURAS_COMUNESView>)?.FirstOrDefault();
                return row == null
                    ? Error("No se pudo volver a leer la asignatura común guardada.")
                    : new CResult { Result = true, Data = row, CodeHelper = idGuardado, RowsAffected = 1 };
            }
            catch (Exception ex) { return Error(ex.Message); }
            finally { objData.objConnection.Close(); }
        }

        // Qué hace: lee todas las asignaturas concretas aptas para el concepto común.
        // Cómo lo hace: ejecuta el procedimiento que agrega carrera, facultad y planes existentes.
        public Task<CResult> Materias(int empresa, int asignaturaComun)
            => Read<ACA_ASIGNATURAS_COMUNESAsignaturaView>("PRAL_DATA_ACA_ASIGNATURAS_COMUNES_ASIGNATURAS",
                new List<CParameter>
                {
                    P("@CORR_EMPRESA", DbType.Int32, empresa),
                    P("@CORR_ASIGNATURA_COMUN", DbType.Int32, asignaturaComun)
                }, true);

        // Qué hace: guarda la asociación y devuelve la asignatura concreta afectada.
        // Cómo lo hace: consume la fila resultante del procedimiento para que el SPA actualice memoria sin GetAll.
        public async Task<CResult> AsociarMateria(int empresa, ACA_ASIGNATURAS_COMUNESAsignaturaInput data, string user, string station)
        {
            var result = await Read<ACA_ASIGNATURAS_COMUNESAsignaturaView>(
                "PRAL_MTTO_ACA_ASIGNATURAS_COMUNES_ASIGNATURAS",
                new List<CParameter>
                {
                    P("@CORR_EMPRESA", DbType.Int32, empresa),
                    P("@CORR_ASIGNATURA_COMUN", DbType.Int32, data.CORR_ASIGNATURA_COMUN),
                    P("@CORR_ASIGNATURA", DbType.Int32, data.CORR_ASIGNATURA),
                    P("@ACTIVO", DbType.Boolean, data.ACTIVO),
                    P("@USUARIO", DbType.AnsiString, user),
                    P("@ESTACION", DbType.AnsiString, station)
                }, true);

            if (!result.Result) return result;
            var row = (result.Data as List<ACA_ASIGNATURAS_COMUNESAsignaturaView>)?.FirstOrDefault();
            return row == null
                ? Error("No se pudo leer la asignatura concreta actualizada.")
                : new CResult { Result = true, Data = row, RowsAffected = 1 };
        }
    }
}
