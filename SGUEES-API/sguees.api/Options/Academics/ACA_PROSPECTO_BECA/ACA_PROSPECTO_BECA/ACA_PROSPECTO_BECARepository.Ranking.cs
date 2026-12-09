using System;
using System.Collections.Generic;
using System.Data;
using System.Threading.Tasks;
using eFramework.Core;
using sguees.Models;
namespace sguees.Repositories {
 public partial class ACA_PROSPECTO_BECARepository {
  public Task<CResult> RankingRevisionAsync(int empresa,int solicitud,string usuario)=>LeerAsync<BecaRankingRevisionFila>("V_ACA_BECA_RANKING_REVISION_MTTO",new List<CParameter>{
   new(){ParameterName="CORR_EMPRESA",Value=empresa,DbType=DbType.Int32},new(){ParameterName="CORR_PROSPECTO_BECA",Value=solicitud,DbType=DbType.Int32},new(){ParameterName="LOGIN_SISTEMA",Value=usuario,DbType=DbType.AnsiString,Size=30}},"TIPO,CLAVE");
  public async Task<CResult> RevisarRankingAsync(int empresa,BecaRankingRevisionCambio d,string usuario,string estacion) {
   try {
    var p=new List<CParameter>{new(){ParameterName="@Empresa",Value=empresa,DbType=DbType.Int32},new(){ParameterName="@Solicitud",Value=d.CORR_PROSPECTO_BECA,DbType=DbType.Int32},
     new(){ParameterName="@Codigo",Value=(object)d.CODIGO_CRITERIO??DBNull.Value,DbType=DbType.AnsiString,Size=50},new(){ParameterName="@Requisito",Value=(object)d.CORR_BECA_REQUISITO??DBNull.Value,DbType=DbType.Int32},
     new(){ParameterName="@Cumple",Value=d.CUMPLE.Value,DbType=DbType.Boolean},new(){ParameterName="@Puntos",Value=(object)d.PUNTOS??DBNull.Value,DbType=DbType.Decimal},
     new(){ParameterName="@Observacion",Value=d.OBSERVACION,DbType=DbType.String,Size=1000},new(){ParameterName="@Usuario",Value=usuario,DbType=DbType.AnsiString,Size=100},new(){ParameterName="@Estacion",Value=estacion,DbType=DbType.AnsiString,Size=50},
     new(){ParameterName="@VersionConfiguracion",Value=d.VERSION_CONFIGURACION,DbType=DbType.Binary,Size=8},new(){ParameterName="@VersionRevision",Value=(object)d.VERSION_REVISION??DBNull.Value,DbType=DbType.Binary,Size=8},
     new(){ParameterName="@VersionSolicitud",Value=d.VERSION_SOLICITUD,DbType=DbType.Binary,Size=8},new(){ParameterName="@Huella",Value=d.HUELLA_RESPUESTAS,DbType=DbType.Binary,Size=32}};
    await objData.ExecCmd(CommandType.StoredProcedure,"ACA_SP_BECA_RANKING_REVISAR_EDITOR",true,p);
    return new CResult{Result=true,RowsAffected=1};
   }catch(Exception ex){return new CResult{ErrorCode=-1,ErrorMessage=ex.Message};}finally{objData.objConnection.Close();}
  }
 }
}
