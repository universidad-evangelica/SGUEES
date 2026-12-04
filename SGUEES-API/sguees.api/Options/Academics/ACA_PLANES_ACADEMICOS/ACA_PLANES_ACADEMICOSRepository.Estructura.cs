using System.Data;
using eFramework.Core;
using eFramework.Data;
using Microsoft.Data.SqlClient;
using sguees.Models;
namespace sguees.Repositories
{
    public partial class ACA_PLANES_ACADEMICOSRepository
    {
        private static CParameter Param(string name, DbType type, object value) => new() { ParameterName=name,DbType=type,Value=value ?? DBNull.Value,Size=type==DbType.Binary ? 8 : 0 };
        private async Task<List<T>> LeerEstructura<T>(int empresa,int plan,string tipo) where T:new()
        {
            try
            {
                using var reader=await objData.GetDataReader(CommandType.StoredProcedure,"PRAL_DATA_ACA_PLAN_ESTRUCTURA",new List<CParameter> {
                    Param("@empresa",DbType.Int32,empresa),Param("@plan",DbType.Int32,plan),Param("@tipo",DbType.AnsiString,tipo) });
                return new List<T>().FromDataReader(reader).ToList();
            }
            finally {objData.objConnection.Close();}
        }
        public async Task<CResult> CatalogoCiclos(int empresa)
        {
            try
            {
                var ciclos=await LeerEstructura<ACA_PLAN_CICLO_CATALOGOView>(empresa,0,"CICLOS_LISTADO");
                var carreras=await LeerEstructura<ACA_PLAN_CICLO_CARRERAView>(empresa,0,"CICLO_CARRERAS");
                return new CResult {Result=true,Data=new {Ciclos=ciclos,Carreras=carreras}};
            }
            catch(Exception ex){return Error(ex.Message);}
        }
        public async Task<CResult> Listado(int empresa)
        {
            try {return new CResult {Result=true,Data=await LeerEstructura<ACA_PLAN_LISTADOView>(empresa,0,"PLANES")};}
            catch(Exception ex){return Error(ex.Message);}
        }
        public async Task<CResult> CarrerasEstructura(int empresa)
        {
            try {return new CResult {Result=true,Data=await LeerEstructura<ACA_PLAN_CARRERAView>(empresa,0,"CARRERAS")};}
            catch(Exception ex){return Error(ex.Message);}
        }
        public async Task<CResult> Estructura(int empresa,int plan)
        {
            try
            {
                var cabecera=(await LeerEstructura<ACA_PLAN_ESTRUCTURA_CABECERAView>(empresa,plan,"CABECERA")).Single();
                var niveles=await LeerEstructura<ACA_PLAN_NIVELView>(empresa,plan,"NIVELES");
                var materias=await LeerEstructura<ACA_PLAN_MATERIAView>(empresa,plan,"MATERIAS");
                var ciclos=await LeerEstructura<ACA_PLAN_CICLO_ACTIVOView>(empresa,plan,"CICLOS_ACTIVOS");
                var vinculos=await LeerEstructura<ACA_PLAN_VINCULOView>(empresa,plan,"VINCULOS");
                var actual=(await LeerEstructura<ACA_PLAN_ESTRUCTURA_CABECERAView>(empresa,plan,"CABECERA")).Single();
                if(!cabecera.VERSION_CURRICULO.SequenceEqual(actual.VERSION_CURRICULO))
                    return new CResult {ErrorCode=51009,ErrorMessage="El plan cambió durante la consulta. Actualice la pantalla."};
                return new CResult {Result=true,Data=new {Cabecera=cabecera,Niveles=niveles,Asignaturas=materias,CiclosActivos=ciclos,Vinculos=vinculos}};
            }
            catch(Exception ex){return Error(ex.Message);}
        }
        public async Task<CResult> GuardarEstructura(int empresa,ACA_PLAN_ESTRUCTURAInput input,string user,string station)
        {
            try
            {
                await objData.ExecCmd(CommandType.StoredProcedure,"PRAL_MTTO_ACA_PLAN_ESTRUCTURA",false,new List<CParameter> {
                    Param("@empresa",DbType.Int32,empresa),Param("@plan",DbType.Int32,input.CORR_PLAN_ACADEMICO),Param("@accion",DbType.AnsiString,input.ACCION),
                    Param("@version",DbType.Binary,input.VERSION),Param("@usuario",DbType.AnsiString,user),Param("@estacion",DbType.AnsiString,station),
                    Param("@nivel",DbType.Int32,input.CORR_NIVEL_PLAN),Param("@nombre",DbType.String,input.NOMBRE_NIVEL),Param("@orden",DbType.Int32,input.ORDEN),
                    Param("@asignatura",DbType.Int32,input.CORR_ASIGNATURA),Param("@secuencia",DbType.Int32,input.SECUENCIA),Param("@ciclo",DbType.Int32,input.CORR_CICLO_ACADEMICO),
                    Param("@sede",DbType.Int32,input.CORR_SEDE),Param("@activo",DbType.Boolean,input.ACTIVO) });
                return new CResult {Result=true};
            }
            catch(SqlException ex) when(ex.Number==51009){return new CResult {ErrorCode=51009,ErrorMessage=ex.Message};}
            catch(Exception ex){return Error(ex.Message);}
            finally {objData.objConnection.Close();}
        }
    }
}
