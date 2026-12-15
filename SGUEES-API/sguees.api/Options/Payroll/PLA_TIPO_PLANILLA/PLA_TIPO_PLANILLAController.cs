// Endpoints REST del catálogo Payroll de tipo de planilla.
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
    // Qué hace: expone el CRUD del catálogo de tipo de planilla con autorización por política.
    public class PLA_TIPO_PLANILLAController : ControllerBase
    {
        private readonly IPLA_TIPO_PLANILLAService _service;

        public PLA_TIPO_PLANILLAController(IPLA_TIPO_PLANILLAService service)
        {
            _service = service ?? throw new ArgumentNullException(nameof(service));
        }

        [HttpGet("GetAll")]
        [Authorize(Policy = "/pla-tipo-planilla|R")]
        // Qué hace: lista los tipos de planilla de la empresa en sesión.
        // Cómo: fija CORR_EMPRESA y llama a GetAllAsync del servicio.
        public async Task<CResult> GetAll([FromQuery] PLA_TIPO_PLANILLAParam Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            return await _service.GetAllAsync(Data);
        }

        [HttpGet("Get")]
        [Authorize(Policy = "/pla-tipo-planilla|R")]
        // Qué hace: obtiene un tipo de planilla de la empresa en sesión.
        // Cómo: fija CORR_EMPRESA y llama a GetAsync del servicio.
        public async Task<CResult> Get([FromQuery] PLA_TIPO_PLANILLAParam Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            return await _service.GetAsync(Data);
        }

        /// <summary>
        /// Lookup para sc-requisicion-personal. Devuelve CORR_TIPO_PLANILLA, NOMBRE_TIPO_PLANILLA y NOMBRE_CORTO.
        /// SPA: getLookUp('SC_REQUISICION_PERSONAL', 'PLA_TIPO_PLANILLA', 'GetCORR_TIPO_PLANILLA', ...).
        /// </summary>
        [HttpGet("GetCORR_TIPO_PLANILLA_SC_REQUISICION_PERSONAL")]
        [Authorize(Policy = "/sc-requisicion-personal|R")]
        public async Task<CResult> GetCORR_TIPO_PLANILLA_SC_REQUISICION_PERSONAL([FromQuery] PLA_TIPO_PLANILLAParam Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            return ProyectarLookUp(await _service.GetAllAsync(Data));
        }

        /// <summary>
        /// Lookup para sc-tipo-contratacion. Devuelve CORR_TIPO_PLANILLA, NOMBRE_TIPO_PLANILLA y NOMBRE_CORTO.
        /// SPA: getLookUp('SC_TIPO_CONTRATACION', 'PLA_TIPO_PLANILLA', 'GetCORR_TIPO_PLANILLA', ...).
        /// </summary>
        [HttpGet("GetCORR_TIPO_PLANILLA_SC_TIPO_CONTRATACION")]
        [Authorize(Policy = "/sc-tipo-contratacion|R")]
        public async Task<CResult> GetCORR_TIPO_PLANILLA_SC_TIPO_CONTRATACION([FromQuery] PLA_TIPO_PLANILLAParam Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            return ProyectarLookUp(await _service.GetAllAsync(Data));
        }

        [HttpPost]
        [Authorize(Policy = "/pla-tipo-planilla|C")]
        // Qué hace: crea un tipo de planilla nuevo.
        // Cómo: completa la auditoría de creación y llama a CreateAsync del servicio.
        public async Task<IActionResult> Post(PLA_TIPO_PLANILLATable Data)
        {
            SetCreateAudit(Data);

            var resultado = await _service.CreateAsync(Data, GetUsuario(), ClientInfoHelper.GetClientStation(HttpContext));
            return resultado.ErrorCode == 0 ? StatusCode(201, resultado) : BadRequest(resultado);
        }

        [HttpPut]
        [Authorize(Policy = "/pla-tipo-planilla|U")]
        // Qué hace: actualiza un tipo de planilla existente.
        // Cómo: copia la llave de la URL al cuerpo, completa la auditoría y llama a UpdateAsync del servicio.
        public async Task<IActionResult> Put(PLA_TIPO_PLANILLATable Data)
        {
            this.ApplyQueryKeys(Data, nameof(PLA_TIPO_PLANILLATable.CORR_TIPO_PLANILLA));
            SetUpdateAudit(Data);

            var resultado = await _service.UpdateAsync(Data, GetUsuario(), ClientInfoHelper.GetClientStation(HttpContext));
            return resultado.ErrorCode == 0 ? StatusCode(201, resultado) : BadRequest(resultado);
        }

        [HttpDelete]
        [Authorize(Policy = "/pla-tipo-planilla|D")]
        // Qué hace: elimina un tipo de planilla de la empresa en sesión.
        // Cómo: fija CORR_EMPRESA y llama a DeleteAsync del servicio.
        public async Task<IActionResult> Delete([FromQuery] PLA_TIPO_PLANILLATable Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();

            var resultado = await _service.DeleteAsync(Data, GetUsuario(), ClientInfoHelper.GetClientStation(HttpContext));
            return resultado.ErrorCode == 0 ? Ok(resultado) : BadRequest(resultado);
        }

        // Qué hace: deja en el lookup solo correlativo, nombre y nombre corto.
        private static CResult ProyectarLookUp(CResult resultado)
        {
            if (resultado?.Data is System.Collections.Generic.List<PLA_TIPO_PLANILLAView> rows)
            {
                resultado.Data = rows.Select(x => new
                {
                    x.CORR_TIPO_PLANILLA,
                    x.NOMBRE_TIPO_PLANILLA,
                    x.NOMBRE_CORTO
                }).ToList();
                resultado.RowsAffected = rows.Count;
            }

            return resultado;
        }

        // Qué hace: obtiene CORR_EMPRESA del claim del usuario autenticado.
        private int GetCorrEmpresa()
        {
            var claim = User.Claims.FirstOrDefault(e => e.Type == "CORR_EMPRESA");
            return claim != null && int.TryParse(claim.Value, out var corrEmpresa) ? corrEmpresa : 0;
        }

        // Qué hace: obtiene el identificador de usuario desde los claims.
        private string GetUsuario()
        {
            return User.Claims.ToList().SingleOrDefault(e => e.Type == ClaimTypes.NameIdentifier).Value;
        }

        // Qué hace: completa los datos de auditoría de un registro nuevo.
        private void SetCreateAudit(PLA_TIPO_PLANILLATable Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            Data.USUARIO_CREA = GetUsuario();
            Data.ESTACION_CREA = ClientInfoHelper.GetClientStation(HttpContext);
            Data.FECHA_CREA = DateTime.Now;
            Data.USUARIO_ACTU = Data.USUARIO_CREA;
            Data.ESTACION_ACTU = Data.ESTACION_CREA;
            Data.FECHA_ACTU = Data.FECHA_CREA;
        }

        // Qué hace: completa los datos de auditoría de una actualización.
        private void SetUpdateAudit(PLA_TIPO_PLANILLATable Data)
        {
            Data.CORR_EMPRESA = GetCorrEmpresa();
            Data.USUARIO_ACTU = GetUsuario();
            Data.ESTACION_ACTU = ClientInfoHelper.GetClientStation(HttpContext);
            Data.FECHA_ACTU = DateTime.Now;
        }
    }
}
