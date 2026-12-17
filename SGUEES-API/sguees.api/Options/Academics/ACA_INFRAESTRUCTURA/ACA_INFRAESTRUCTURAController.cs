using System.Security.Claims;
using eFramework.Core;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using sguees.api.Shared;
using sguees.Models;
using sguees.Services;

namespace sguees.Controllers;

[ApiController, Authorize, Route("[controller]")]
public sealed class ACA_INFRAESTRUCTURAController : ControllerBase
{
    private readonly IACA_INFRAESTRUCTURAService service;
    public ACA_INFRAESTRUCTURAController(IACA_INFRAESTRUCTURAService service) { this.service = service; }
    private int Empresa => int.TryParse(User.FindFirstValue("CORR_EMPRESA"), out var id) ? id : 0;
    private string Usuario => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.Identity?.Name;
    private string Estacion => ClientInfoHelper.GetClientStation(HttpContext);
    private IActionResult Result(CResult r) => r.Result ? Ok(r) : r.ErrorCode == 51009 ? Conflict(r) : BadRequest(r);

    [HttpGet("Catalogos"), Authorize(Policy = "/aca-infraestructura-aulas|R")]
    public Task<CResult> Catalogos() => service.Catalogos(Empresa);
    [HttpGet("Instalaciones"), Authorize(Policy = "/aca-infraestructura-aulas|R")]
    public Task<CResult> Instalaciones(int CORR_SEDE = 0) => service.Instalaciones(Empresa, CORR_SEDE);
    [HttpGet("Niveles"), Authorize(Policy = "/aca-infraestructura-aulas|R")]
    public Task<CResult> Niveles(int CORR_SEDE = 0) => service.Niveles(Empresa, CORR_SEDE);
    [HttpGet("Aulas"), Authorize(Policy = "/aca-infraestructura-aulas|R")]
    public Task<CResult> Aulas(int CORR_SEDE = 0) => service.Aulas(Empresa, CORR_SEDE);

    [HttpPost("Categorias"), Authorize(Policy = "/aca-infraestructura-aulas|C")]
    public async Task<IActionResult> NuevaCategoria(InfraCategoria d) => Result(await service.GuardarCategoria(d, false, Empresa, Usuario, Estacion));
    [HttpPut("Categorias"), Authorize(Policy = "/aca-infraestructura-aulas|U")]
    public async Task<IActionResult> Categoria(InfraCategoria d) => Result(await service.GuardarCategoria(d, true, Empresa, Usuario, Estacion));
    [HttpPost("Instalaciones"), Authorize(Policy = "/aca-infraestructura-aulas|C")]
    public async Task<IActionResult> NuevaInstalacion(InfraInstalacion d) => Result(await service.GuardarInstalacion(d, false, Empresa, Usuario, Estacion));
    [HttpPut("Instalaciones"), Authorize(Policy = "/aca-infraestructura-aulas|U")]
    public async Task<IActionResult> Instalacion(InfraInstalacion d) => Result(await service.GuardarInstalacion(d, true, Empresa, Usuario, Estacion));
    [HttpPost("Niveles"), Authorize(Policy = "/aca-infraestructura-aulas|C")]
    public async Task<IActionResult> NuevoNivel(InfraNivel d) => Result(await service.GuardarNivel(d, false, Empresa, Usuario, Estacion));
    [HttpPut("Niveles"), Authorize(Policy = "/aca-infraestructura-aulas|U")]
    public async Task<IActionResult> Nivel(InfraNivel d) => Result(await service.GuardarNivel(d, true, Empresa, Usuario, Estacion));
    [HttpPost("Aulas"), Authorize(Policy = "/aca-infraestructura-aulas|C")]
    public async Task<IActionResult> NuevaAula(InfraAula d) => Result(await service.GuardarAula(d, false, Empresa, Usuario, Estacion));
    [HttpPut("Aulas"), Authorize(Policy = "/aca-infraestructura-aulas|U")]
    public async Task<IActionResult> Aula(InfraAula d) => Result(await service.GuardarAula(d, true, Empresa, Usuario, Estacion));
}
