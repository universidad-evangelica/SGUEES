using System;
using System.Collections.Generic;
using System.Data;
using System.Threading.Tasks;
using eFramework.Core;
using sguees.Models;
using sguees.Repositories;

namespace sguees.Services
{
	public class SC_REQUISICION_OBSERVADORESService: ISC_REQUISICION_OBSERVADORESService
	{
		private readonly ISC_REQUISICION_OBSERVADORESRepository _repo;
		private readonly IGEN_NOTIFICACIONService _notificacion;

		public SC_REQUISICION_OBSERVADORESService(
			ISC_REQUISICION_OBSERVADORESRepository repo,
			IGEN_NOTIFICACIONService notificacion)
		{
			_repo = repo;
			_notificacion = notificacion ?? throw new ArgumentNullException(nameof(notificacion));
		}

		public async Task<CResult> GetAllAsync(SC_REQUISICION_OBSERVADORESParam xWhere)
		{
			var p = new List<CParameter>
			{
			};

			return await _repo.GetAllAsync(p);
		}

		public async Task<CResult> GetAsync(SC_REQUISICION_OBSERVADORESParam xWhere)
		{
			var p = new List<CParameter>
			{
			};

			return await _repo.GetAsync(p);
		}

		public async Task<CResult> CreateAsync(SC_REQUISICION_OBSERVADORESTable Data, string vLOGIN_SISTEMA, string vESTACION)
		{
			return await _repo.CreateAsync(Data, vLOGIN_SISTEMA, vESTACION);
		}

		public async Task<CResult> UpdateAsync(SC_REQUISICION_OBSERVADORESTable Data, string vLOGIN_SISTEMA, string vESTACION)
		{
			return await _repo.UpdateAsync(Data, vLOGIN_SISTEMA, vESTACION);
		}

		public async Task<CResult> DeleteAsync(SC_REQUISICION_OBSERVADORESTable Data, string vLOGIN_SISTEMA, string vESTACION)
		{
			return await _repo.DeleteAsync(Data, vLOGIN_SISTEMA, vESTACION);
		}

		public async Task<CResult> GetAllBy_CORR_REQUISICION_PERSONAL(SC_REQUISICION_OBSERVADORESParam xWhere)
		{
			var p = new List<CParameter>
			{
				new CParameter() {ParameterName="CORR_EMPRESA",Value= xWhere.CORR_EMPRESA, DbType=DbType.Int32},
				new CParameter() {ParameterName="CORR_REQUISICION_PERSONAL",Value= xWhere.CORR_REQUISICION_PERSONAL, DbType=DbType.Int32}
			};

			return await _repo.GetAllBy_CORR_REQUISICION_PERSONAL(p);
		}

		/// <summary>
		/// Al agregar observador a la requisición: campana → siempre bandeja TH (+ corr/tipo).
		/// </summary>
		public async Task<CResult> CreateBy_CORR_REQUISICION_PERSONAL(SC_REQUISICION_OBSERVADORESTable Data, string vLOGIN_SISTEMA, string vESTACION)
		{
			var resultado = await _repo.CreateBy_CORR_REQUISICION_PERSONAL(Data, vLOGIN_SISTEMA, vESTACION);
			if (!resultado.Result || Data == null)
			{
				return resultado;
			}

			var corrReq = Data.CORR_REQUISICION_PERSONAL ?? 0;
			var loginActor = (vLOGIN_SISTEMA ?? string.Empty).Trim();
			var loginDestino = Data.LOGIN_SISTEMA?.Trim();
			if (string.IsNullOrWhiteSpace(loginDestino)
				|| string.Equals(loginDestino, loginActor, StringComparison.OrdinalIgnoreCase))
			{
				return resultado;
			}

			try
			{
				var urlDestino = await _notificacion.ResolverUrlBandejaThAsync(
					corrReq > 0 ? corrReq : null,
					"REQUISICION");

				await _notificacion.NotificarUsuarioAsync(
					corrEmpresa: Data.CORR_EMPRESA,
					loginDestino: loginDestino,
					titulo: "Nuevo Observador",
					mensaje: "Se ha añadido un observador a la requisición No." + corrReq,
					urlDestino: urlDestino,
					usuarioCrea: string.IsNullOrWhiteSpace(loginActor) ? Data.USUARIO_CREA : loginActor,
					estacionCrea: string.IsNullOrWhiteSpace(vESTACION) ? Data.ESTACION_CREA : vESTACION);
			}
			catch
			{
				// El alta del observador ya quedó confirmada.
			}

			return resultado;
		}
	}
}
