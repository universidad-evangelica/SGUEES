using System.Security.Claims;
using eFramework.Core;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using sguees.api.Shared;
using sguees.Models;
using sguees.Services;
namespace sguees.Controllers;
[ApiController, Authorize, Route("[controller]")]
public sealed class ACA_OFERTA_ACADEMICAController : ControllerBase
{
    private readonly IACA_OFERTA_ACADEMICAService service;
    public ACA_OFERTA_ACADEMICAController(IACA_OFERTA_ACADEMICAService service) { this.service = service; }
    private int Empresa => int.TryParse(User.FindFirstValue("CORR_EMPRESA"), out var id) ? id : 0;
    private string Usuario => User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.Identity?.Name;
    private IActionResult Resultado(CResult r) => r.Result ? Ok(r) : r.ErrorCode == 51009 ? Conflict(r) : BadRequest(r);
    [HttpGet("Catalogos"), Authorize(Policy = "/aca-oferta-academica|R")]
    public Task<CResult> Catalogos(string tipo, [FromQuery] OfertaFiltro filtro) => service.Catalogos(Empresa, tipo, filtro);
    [HttpGet("Ofertas"), Authorize(Policy = "/aca-oferta-academica|R")]
    public Task<CResult> Ofertas([FromQuery] OfertaFiltro filtro) => service.Ofertas(Empresa, filtro);
    [HttpGet("Detalle"), Authorize(Policy = "/aca-oferta-academica|R")]
    public async Task<IActionResult> Detalle(int id) => Resultado(await service.Detalle(Empresa, id));
    [HttpPost("Ofertas"), Authorize(Policy = "/aca-oferta-academica|C")]
    public async Task<IActionResult> Nuevo(OfertaAcademicaInput data) => Resultado(await service.Guardar(Empresa, data, false, Usuario, ClientInfoHelper.GetClientStation(HttpContext)));
    [HttpPut("Ofertas"), Authorize(Policy = "/aca-oferta-academica|U")]
    public async Task<IActionResult> Guardar(OfertaAcademicaInput data) => Resultado(await service.Guardar(Empresa, data, true, Usuario, ClientInfoHelper.GetClientStation(HttpContext)));
}
