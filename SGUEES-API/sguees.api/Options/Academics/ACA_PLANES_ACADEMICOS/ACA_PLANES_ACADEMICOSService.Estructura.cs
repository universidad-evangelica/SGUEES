using eFramework.Core;
using sguees.Models;
namespace sguees.Services
{
    public partial class ACA_PLANES_ACADEMICOSService
    {
        public Task<CResult> CatalogoCiclos(int empresa) => empresa>0 ? _repo.CatalogoCiclos(empresa) : Task.FromResult(new CResult {ErrorMessage="Empresa de sesión requerida.",ErrorCode=51000});
        public Task<CResult> Listado(int empresa) => empresa>0 ? _repo.Listado(empresa) : Task.FromResult(new CResult {ErrorMessage="Empresa de sesión requerida.",ErrorCode=51000});
        public Task<CResult> CarrerasEstructura(int empresa) => empresa>0 ? _repo.CarrerasEstructura(empresa) : Task.FromResult(new CResult {ErrorMessage="Empresa de sesión requerida.",ErrorCode=51000});
        public Task<CResult> Estructura(int empresa,int plan) => empresa>0 && plan>0 ? _repo.Estructura(empresa,plan) : Task.FromResult(new CResult {ErrorMessage="Seleccione un plan válido.",ErrorCode=51000});
        public Task<CResult> GuardarEstructura(int empresa,ACA_PLAN_ESTRUCTURAInput input,string user,string station)
        {
            if(empresa<=0 || string.IsNullOrWhiteSpace(user) || input==null || input.CORR_PLAN_ACADEMICO<=0 || input.VERSION?.Length!=8
                || input.CORR_NIVEL_PLAN<0 || input.ORDEN<0 || input.SECUENCIA<0
                || (input.ACCION!="NIVEL" && input.ACCION!="MATERIA" && input.ACCION!="VINCULO"))
                return Task.FromResult(new CResult {ErrorCode=51000,ErrorMessage="Seleccione un plan actualizado y una operación válida."});
            if(input.ACCION=="NIVEL")input.NOMBRE_NIVEL=$"Nivel {input.ORDEN}";
            if((input.ACCION=="NIVEL" && (input.ORDEN<=0))
                || (input.ACCION=="MATERIA" && (input.CORR_ASIGNATURA<=0 || (input.ACTIVO && (input.CORR_NIVEL_PLAN<=0 || input.SECUENCIA<=0))))
                || (input.ACCION=="VINCULO" && (input.CORR_NIVEL_PLAN<=0 || input.CORR_CICLO_ACADEMICO<=0 || input.CORR_SEDE<=0)))
                return Task.FromResult(new CResult {ErrorCode=51000,ErrorMessage="Complete el nivel, la secuencia o el ciclo según la operación."});
            return _repo.GuardarEstructura(empresa,input,user,station);
        }
    }
}
