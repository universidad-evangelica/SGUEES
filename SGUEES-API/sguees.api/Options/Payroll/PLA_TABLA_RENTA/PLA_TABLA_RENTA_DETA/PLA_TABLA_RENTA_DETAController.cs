// Qué hace: endpoints de rangos de la tabla de renta. Usa los permisos de /pla-tabla-renta.
using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using eFramework.Core;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using sguees.api.Shared;
using SGUEES.Models;
using SGUEES.Services;

namespace SGUEES.Controllers
{
    [Authorize]
    [ApiController]
    [Route("[controller]")]
    public class PLA_TABLA_RENTA_DETAController : ControllerBase
    {
        private readonly IPLA_TABLA_RENTA_DETAService _service;

        public PLA_TABLA_RENTA_DETAController(IPLA_TABLA_RENTA_DETAService service)
        {
            _service = service ?? throw new ArgumentNullException(nameof(service));
        }

        [HttpGet("GetAll")]
        [Authorize(Policy = "/pla-tabla-renta|R")]
        public async Task<CResult> GetAll([FromQuery] PLA_TABLA_RENTA_DETAParam Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            return await _service.GetAllAsync(Data);
        }

        [HttpPost]
        [Authorize(Policy = "/pla-tabla-renta|U")]
        public async Task<IActionResult> Post(PLA_TABLA_RENTA_DETATable Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            var resultado = await _service.CreateAsync(Data, GetUsuario(), ClientInfoHelper.GetClientStation(HttpContext));
            return resultado.ErrorCode == 0 ? Ok(resultado) : BadRequest(resultado);
        }

        [HttpPut]
        [Authorize(Policy = "/pla-tabla-renta|U")]
        public async Task<IActionResult> Put(PLA_TABLA_RENTA_DETATable Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            this.ApplyQueryKeys(
                Data,
                nameof(PLA_TABLA_RENTA_DETATable.CORR_TABLA),
                nameof(PLA_TABLA_RENTA_DETATable.CORR_RANGO));
            var resultado = await _service.UpdateAsync(Data, GetUsuario(), ClientInfoHelper.GetClientStation(HttpContext));
            return resultado.ErrorCode == 0 ? Ok(resultado) : BadRequest(resultado);
        }

        [HttpDelete]
        [Authorize(Policy = "/pla-tabla-renta|U")]
        public async Task<IActionResult> Delete([FromQuery] PLA_TABLA_RENTA_DETATable Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            var resultado = await _service.DeleteAsync(Data, GetUsuario(), ClientInfoHelper.GetClientStation(HttpContext));
            return resultado.ErrorCode == 0 ? Ok(resultado) : BadRequest(resultado);
        }

        private int GetCorrEmpresa()
        {
            var claim = User.Claims.FirstOrDefault(e => e.Type == "CORR_EMPRESA");
            return claim != null && int.TryParse(claim.Value, out var corrEmpresa) ? corrEmpresa : 0;
        }

        private string GetUsuario()
        {
            return User.Claims.ToList().SingleOrDefault(e => e.Type == ClaimTypes.NameIdentifier)?.Value ?? string.Empty;
        }
    }
}
