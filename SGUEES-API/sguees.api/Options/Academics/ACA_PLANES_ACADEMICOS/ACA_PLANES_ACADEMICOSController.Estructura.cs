using System.Security.Claims;
using eFramework.Core;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using sguees.api.Shared;
using sguees.Models;
namespace sguees.Controllers
{
    public partial class ACA_PLANES_ACADEMICOSController
    {
        [HttpGet("CatalogoCiclos"),Authorize(Policy="/aca-planes-academicos|R")]
        public Task<CResult> CatalogoCiclos() => _service.CatalogoCiclos(Empresa);
        [HttpGet("Listado"),Authorize(Policy="/aca-planes-academicos|R")]
        public Task<CResult> Listado() => _service.Listado(Empresa);
        [HttpGet("Carreras"),Authorize(Policy="/aca-planes-academicos|R")]
        public Task<CResult> CarrerasEstructura() => _service.CarrerasEstructura(Empresa);
        [HttpGet("Estructura"),Authorize(Policy="/aca-planes-academicos|R")]
        public Task<CResult> Estructura(int CORR_PLAN_ACADEMICO) => _service.Estructura(Empresa,CORR_PLAN_ACADEMICO);
        [HttpPut("Estructura"),Authorize(Policy="/aca-planes-academicos|U")]
        public async Task<IActionResult> GuardarEstructura(ACA_PLAN_ESTRUCTURAInput input)
        {
            var result=await _service.GuardarEstructura(Empresa,input,User.FindFirstValue(ClaimTypes.NameIdentifier),ClientInfoHelper.GetClientStation(HttpContext));
            return result.Result ? Ok(result) : result.ErrorCode==51009 ? Conflict(result) : BadRequest(result);
        }
    }
}
