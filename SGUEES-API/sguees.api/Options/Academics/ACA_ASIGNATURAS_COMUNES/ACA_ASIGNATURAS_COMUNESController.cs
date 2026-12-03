using System.Security.Claims;
using eFramework.Core;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using sguees.api.Shared;
using sguees.Models;
using sguees.Services;

namespace sguees.Controllers
{
    [ApiController, Authorize, Route("[controller]")]
    public class ACA_ASIGNATURAS_COMUNESController : ControllerBase
    {
        private readonly IACA_ASIGNATURAS_COMUNESService service;
        public ACA_ASIGNATURAS_COMUNESController(IACA_ASIGNATURAS_COMUNESService service) { this.service = service; }

        private int Empresa => int.TryParse(User.FindFirstValue("CORR_EMPRESA"), out var empresa) ? empresa : 0;
        private string Usuario => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.Identity?.Name;

        [HttpGet("GetAll"), Authorize(Policy = "/aca-asignaturas-comunes|R")]
        public Task<CResult> GetAll() => service.GetAllAsync(Empresa);

        [HttpPost, Authorize(Policy = "/aca-asignaturas-comunes|C")]
        public Task<IActionResult> Post([FromBody] ACA_ASIGNATURAS_COMUNESTable data) => Save(data, false);

        [HttpPut, Authorize(Policy = "/aca-asignaturas-comunes|U")]
        public Task<IActionResult> Put([FromBody] ACA_ASIGNATURAS_COMUNESTable data) => Save(data, true);

        private async Task<IActionResult> Save(ACA_ASIGNATURAS_COMUNESTable data, bool update)
        {
            if (data == null)
                return BadRequest(new CResult { ErrorCode = 51000, ErrorMessage = "No se recibieron datos." });
            var result = await service.GuardarAsync(data, update, Empresa, Usuario, ClientInfoHelper.GetClientStation(HttpContext));
            return result.Result ? Ok(result) : BadRequest(result);
        }

        // Qué hace: devuelve las asignaturas de carrera disponibles y vinculadas al concepto común.
        // Cómo lo hace: delega la consulta empresa-scoped al servicio de asignaturas comunes.
        [HttpGet("Materias"), Authorize(Policy = "/aca-asignaturas-comunes|R")]
        public Task<CResult> Materias(int CORR_ASIGNATURA_COMUN)
            => service.Materias(Empresa, CORR_ASIGNATURA_COMUN);

        // Qué hace: asocia o retira una asignatura concreta del concepto común.
        // Cómo lo hace: valida la solicitud y devuelve la fila ya actualizada para parchear la grilla.
        [HttpPut("Materias"), Authorize(Policy = "/aca-asignaturas-comunes|U")]
        public async Task<IActionResult> AsociarMateria([FromBody] ACA_ASIGNATURAS_COMUNESAsignaturaInput data)
        {
            var result = await service.AsociarMateria(Empresa, data, Usuario, ClientInfoHelper.GetClientStation(HttpContext));
            return result.Result ? Ok(result) : BadRequest(result);
        }
    }
}
