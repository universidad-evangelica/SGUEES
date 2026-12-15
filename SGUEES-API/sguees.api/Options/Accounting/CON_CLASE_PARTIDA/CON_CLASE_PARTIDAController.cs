using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Linq;
using eFramework.Core;
using sguees.Models;
using sguees.Services;
using sguees.api.Shared;

namespace sguees.Controllers
{
	[Authorize]
	[Route("[controller]")]
	[ApiController]
	public class CON_CLASE_PARTIDAController : ControllerBase
	{
		private readonly ICON_CLASE_PARTIDAService _service;
		public CON_CLASE_PARTIDAController(ICON_CLASE_PARTIDAService service) { _service = service ?? throw new ArgumentNullException(nameof(_service)); }

		[HttpGet("GetAll")]
		[Authorize(Policy = "/con-clase-partida|R")]
		public async Task<CResult> GetAll([FromQuery] CON_CLASE_PARTIDAParam Data)
		{
			Data.CORR_EMPRESA = int.Parse(User.Claims.ToList().SingleOrDefault(e => e.Type == "CORR_EMPRESA").Value);
			return await _service.GetAllAsync(Data);
		}

		[HttpGet("Get")]
		[Authorize(Policy = "/con-clase-partida|R")]
		public async Task<CResult> Get([FromQuery] CON_CLASE_PARTIDAParam Data)
		{
			Data.CORR_EMPRESA = int.Parse(User.Claims.ToList().SingleOrDefault(e => e.Type == "CORR_EMPRESA").Value);
			return await _service.GetAsync(Data);
		}

		[HttpPost]
		[Authorize(Policy = "/con-clase-partida|C")]
		public async Task<IActionResult> Post(CON_CLASE_PARTIDATable Data)
		{
			Data.CORR_EMPRESA = int.Parse(User.Claims.ToList().SingleOrDefault(e => e.Type == "CORR_EMPRESA").Value);
			var resultado = await _service.CreateAsync(Data, User.Claims.ToList().SingleOrDefault(e => e.Type == System.Security.Claims.ClaimTypes.NameIdentifier).Value, ClientInfoHelper.GetClientStation(HttpContext));
			return resultado.ErrorCode == 0 ? StatusCode(201, resultado) : BadRequest(resultado);
		}

		[HttpPut]
		[Authorize(Policy = "/con-clase-partida|U")]
		public async Task<IActionResult> Put(CON_CLASE_PARTIDATable Data)
		{
			Data.CORR_EMPRESA = int.Parse(User.Claims.ToList().SingleOrDefault(e => e.Type == "CORR_EMPRESA").Value);
			var resultado = await _service.UpdateAsync(Data, User.Claims.ToList().SingleOrDefault(e => e.Type == System.Security.Claims.ClaimTypes.NameIdentifier).Value, ClientInfoHelper.GetClientStation(HttpContext));
			return resultado.ErrorCode == 0 ? StatusCode(201, resultado) : BadRequest(resultado);
		}

		[HttpDelete]
		[Authorize(Policy = "/con-clase-partida|D")]
		public async Task<IActionResult> Delete([FromQuery] CON_CLASE_PARTIDATable Data)
		{
			Data.CORR_EMPRESA = int.Parse(User.Claims.ToList().SingleOrDefault(e => e.Type == "CORR_EMPRESA").Value);
			var resultado = await _service.DeleteAsync(Data, "", "");
			return resultado.ErrorCode == 0 ? Ok(resultado) : BadRequest(resultado);
		}

		[HttpGet("GetCORR_CLASE_PARTIDA_PLA_TIPO_PLANILLA")]
		[Authorize(Policy = "/pla-tipo-planilla|R")]
		public async Task<CResult> GetCORR_CLASE_PARTIDA_PLA_TIPO_PLANILLA([FromQuery] CON_CLASE_PARTIDAParam Data)
		{
			Data.CORR_EMPRESA = int.Parse(User.Claims.ToList().SingleOrDefault(e => e.Type == "CORR_EMPRESA").Value);
			return await _service.GetAllAsync(Data);
		}

		[HttpGet("GetCORR_CLASE_PARTIDA_BAN_TIPO_MOVI_BANCARIO")]
		[Authorize(Policy = "/ban-tipo-movi-bancario|R")]
		public async Task<CResult> GetCORR_CLASE_PARTIDA_BAN_TIPO_MOVI_BANCARIO([FromQuery] CON_CLASE_PARTIDAParam Data)
		{
			Data.CORR_EMPRESA = int.Parse(User.Claims.ToList().SingleOrDefault(e => e.Type == "CORR_EMPRESA").Value);
			return await _service.GetAllAsync(Data);
		}

		// --- CON_PARTIDA ---

		[HttpGet("GetCORR_CLASE_PARTIDA_CON_PARTIDA")]
		[Authorize(Policy = "/con-partida|R")]
		public async Task<CResult> GetCORR_CLASE_PARTIDA_CON_PARTIDA([FromQuery] CON_CLASE_PARTIDAParam Data)
		{
			Data.CORR_EMPRESA = int.Parse(User.Claims.ToList().SingleOrDefault(e => e.Type == "CORR_EMPRESA").Value);
			return await _service.GetAllAsync(Data);
		}

		[HttpGet("GetCORR_CLASE_PARTIDA_CON_PARTIDA_APLICAR")]
		[Authorize(Policy = "/con-partida-aplicar|R")]
		public async Task<CResult> GetCORR_CLASE_PARTIDA_CON_PARTIDA_APLICAR([FromQuery] CON_CLASE_PARTIDAParam Data)
		{
			Data.CORR_EMPRESA = int.Parse(User.Claims.ToList().SingleOrDefault(e => e.Type == "CORR_EMPRESA").Value);
			return await _service.GetAllAsync(Data);
		}

		[HttpGet("GetCORR_CLASE_PARTIDA_CON_PARTIDA_DESAPLICAR")]
		[Authorize(Policy = "/con-partida-desaplicar|R")]
		public async Task<CResult> GetCORR_CLASE_PARTIDA_CON_PARTIDA_DESAPLICAR([FromQuery] CON_CLASE_PARTIDAParam Data)
		{
			Data.CORR_EMPRESA = int.Parse(User.Claims.ToList().SingleOrDefault(e => e.Type == "CORR_EMPRESA").Value);
			return await _service.GetAllAsync(Data);
		}

		[HttpGet("GetCORR_CLASE_PARTIDA_CON_PARTIDA_ANULAR")]
		[Authorize(Policy = "/con-partida-anular|R")]
		public async Task<CResult> GetCORR_CLASE_PARTIDA_CON_PARTIDA_ANULAR([FromQuery] CON_CLASE_PARTIDAParam Data)
		{
			Data.CORR_EMPRESA = int.Parse(User.Claims.ToList().SingleOrDefault(e => e.Type == "CORR_EMPRESA").Value);
			return await _service.GetAllAsync(Data);
		}
	}
}
