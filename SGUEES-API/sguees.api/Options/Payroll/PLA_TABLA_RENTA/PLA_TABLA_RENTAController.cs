// Endpoints REST del mantenimiento de tablas de renta.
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
    public class PLA_TABLA_RENTAController : ControllerBase
    {
        private readonly IPLA_TABLA_RENTAService _service;

        public PLA_TABLA_RENTAController(IPLA_TABLA_RENTAService service)
        {
            _service = service ?? throw new ArgumentNullException(nameof(service));
        }

        [HttpGet("GetAll")]
        [Authorize(Policy = "/pla-tabla-renta|R")]
        public async Task<CResult> GetAll([FromQuery] PLA_TABLA_RENTAParam Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            return await _service.GetAllAsync(Data);
        }

        [HttpGet("Get")]
        [Authorize(Policy = "/pla-tabla-renta|R")]
        public async Task<CResult> Get([FromQuery] PLA_TABLA_RENTAParam Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            return await _service.GetAsync(Data);
        }

        /// <summary>
        /// Lookup para pla-tipo-planilla.
        /// SPA: getLookUp('PLA_TIPO_PLANILLA', 'PLA_TABLA_RENTA', 'GetCORR_TABLA', ...).
        /// </summary>
        [HttpGet("GetCORR_TABLA_PLA_TIPO_PLANILLA")]
        [Authorize(Policy = "/pla-tipo-planilla|R")]
        public async Task<CResult> GetCORR_TABLA_PLA_TIPO_PLANILLA([FromQuery] PLA_TABLA_RENTAParam Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            var resultado = await _service.GetLookUpAsync(Data);
            if (resultado?.Data is System.Collections.Generic.List<PLA_TABLA_RENTAView> rows)
            {
                resultado.Data = rows.Select(x => new
                {
                    x.CORR_TABLA,
                    x.NOMBRE_TABLA,
                    x.CLASE_RENTA,
                    x.NOMBRE_CLASE_RENTA
                }).ToList();
                resultado.RowsAffected = rows.Count;
            }

            return resultado;
        }

        [HttpPost]
        [Authorize(Policy = "/pla-tabla-renta|C")]
        public async Task<IActionResult> Post(PLA_TABLA_RENTATable Data)
        {
            SetCreateAudit(Data);
            var resultado = await _service.CreateAsync(Data, GetUsuario(), ClientInfoHelper.GetClientStation(HttpContext));
            return resultado.ErrorCode == 0 ? StatusCode(201, resultado) : BadRequest(resultado);
        }

        [HttpPut]
        [Authorize(Policy = "/pla-tabla-renta|U")]
        public async Task<IActionResult> Put(PLA_TABLA_RENTATable Data)
        {
            this.ApplyQueryKeys(Data, nameof(PLA_TABLA_RENTATable.CORR_TABLA));
            SetUpdateAudit(Data);
            var resultado = await _service.UpdateAsync(Data, GetUsuario(), ClientInfoHelper.GetClientStation(HttpContext));
            return resultado.ErrorCode == 0 ? StatusCode(201, resultado) : BadRequest(resultado);
        }

        [HttpDelete]
        [Authorize(Policy = "/pla-tabla-renta|D")]
        public async Task<IActionResult> Delete([FromQuery] PLA_TABLA_RENTATable Data)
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

        private void SetCreateAudit(PLA_TABLA_RENTATable Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            Data.USUARIO_CREA = GetUsuario();
            Data.ESTACION_CREA = ClientInfoHelper.GetClientStation(HttpContext);
            Data.FECHA_CREA = DateTime.Now;
            Data.USUARIO_ACTU = Data.USUARIO_CREA;
            Data.ESTACION_ACTU = Data.ESTACION_CREA;
            Data.FECHA_ACTU = Data.FECHA_CREA;
        }

        private void SetUpdateAudit(PLA_TABLA_RENTATable Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            Data.USUARIO_ACTU = GetUsuario();
            Data.ESTACION_ACTU = ClientInfoHelper.GetClientStation(HttpContext);
            Data.FECHA_ACTU = DateTime.Now;
        }
    }
}
