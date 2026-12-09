using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Threading.Tasks;
using eFramework.Core;
using System.Text.Json;
using SGUEES.Models;
namespace SGUEES.Repositories {
 public partial class ACA_BEC_TIPORepository {
  public async Task<CResult> RankingPerfilAsync(int empresa,int beca,int version) {
   var r=await LeerConfiguracionAsync<BecaRankingPerfilFila>("V_ACA_BECA_RANKING_PERFIL_MTTO",empresa,beca,version);
   if(!r.Result)return r;
   var fila=((List<BecaRankingPerfilFila>)r.Data).SingleOrDefault();
   if(fila==null)return new CResult{ErrorCode=51000,ErrorMessage="La versión no tiene perfil de ranking en esta beca y empresa."};
   var opciones=await LeerConfiguracionAsync<BecaRankingOpcionPuntos>("V_ACA_BECA_RANKING_OPCION_MTTO",empresa,beca,version);
   if(!opciones.Result)return opciones;
   var puntos=((List<BecaRankingOpcionPuntos>)opciones.Data).ToDictionary(x=>x.CORR_OPCION_BECA,x=>x.PUNTAJE);
   var config=JsonSerializer.Deserialize<BecaRankingConfiguracion>(fila.CONFIGURACION);
   foreach(var criterio in config.criterios)foreach(var opcion in criterio.opciones)opcion.puntos=puntos.GetValueOrDefault(opcion.id);
   return new CResult{Result=true,Data=new BecaRankingPerfil{CORR_BECA=beca,CORR_FORMULARIO_VERSION=version,VERSION_REGISTRO=fila.VERSION_REGISTRO,EDITABLE=fila.EDITABLE,CONFIGURACION=config}};
  }
  public async Task<CResult> GuardarRankingPerfilAsync(int empresa,BecaRankingPerfil d,string usuario,string estacion) {
   try {
    var p=new List<CParameter>{
     new(){ParameterName="@Empresa",Value=empresa,DbType=DbType.Int32},new(){ParameterName="@Beca",Value=d.CORR_BECA,DbType=DbType.Int32},
     new(){ParameterName="@Version",Value=d.CORR_FORMULARIO_VERSION,DbType=DbType.Int32},new(){ParameterName="@VersionRegistro",Value=d.VERSION_REGISTRO,DbType=DbType.Binary,Size=8},
     new(){ParameterName="@Configuracion",Value=JsonSerializer.Serialize(d.CONFIGURACION),DbType=DbType.String,Size=-1},
     new(){ParameterName="@Usuario",Value=usuario,DbType=DbType.AnsiString,Size=100},new(){ParameterName="@Estacion",Value=estacion,DbType=DbType.AnsiString,Size=50}};
    await objData.ExecCmd(CommandType.StoredProcedure,"ACA_SP_BECA_RANKING_GUARDAR_EDITOR",true,p);
    return new CResult{Result=true,RowsAffected=1};
   }catch(Exception ex){return new CResult{ErrorCode=-1,ErrorMessage=ex.Message};}finally{objData.objConnection.Close();}
  }
 }
}
