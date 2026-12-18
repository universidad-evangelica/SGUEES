using System.Collections.Generic;
using System.Threading.Tasks;
using eFramework.Core;
using eFramework.Data;
using SGUEES.Models;

namespace SGUEES.Repositories
{
	public interface ISC_MOVIMIENTO_PERSONALRepository : IRepository<SC_MOVIMIENTO_PERSONALTable>
	{
		/// <summary>Listado filtrado por organigrama del login (PRAL_DATA_SC_MOVIMIENTO_PERSONAL).</summary>
		Task<CResult> GetAllVisibleAsync(List<CParameter> xWhere);

		Task<CResult> AutorizaAsync(SC_MOVIMIENTO_PERSONAL_AUTORIZAParam Data, string vLOGIN_SISTEMA);
		Task<CResult> ProcesarAsync(SC_MOVIMIENTO_PERSONALTable Data, string vLOGIN_SISTEMA, string vESTACION);
		Task<CResult> ConfirmarAsync(SC_MOVIMIENTO_PERSONALTable Data, string vLOGIN_SISTEMA, string vESTACION);
		Task<bool> PuedeEjecutarConfirmacionRequisicionAsync(int corrEmpresa, int corrMovimiento, string login);
		Task<CResult> GetAllAsyncBitacora(List<CParameter> xWhere);
		Task RegistrarBitacoraDocumentoAsync(
			int corrEmpresa,
			int corrMovimiento,
			string login,
			string estacion,
			string estadoDestino,
			string comentario);
		Task<CResult> GetUnidadesUsuarioAsync(List<CParameter> xWhere);
		Task<CResult> GetPuestosByUnidadAsync(List<CParameter> xWhere);
		Task<CResult> GetModalidadesAsync(List<CParameter> xWhere);
		Task<CResult> GetEmpleadosAsync(List<CParameter> xWhere);
		Task<CResult> GetRequisicionAsociadaAsync(List<CParameter> xWhere);
		Task<CResult> RegistrarFechaIngresoAsync(SC_MOVIMIENTO_PERSONALTable Data);
		Task<CResult> GetAccionesFlujoAsync(int corrEmpresa, int corrMovimiento, string login);
		Task<CResult> GetAccionesBandejaTHAsync(int corrEmpresa, int corrMovimiento, string login);
		Task<int> ResolverUnidadDocumentoAsync(int corrEmpresa, int corrMovimiento, string login);
		Task<CResult> GetPendientesActorAsync(List<CParameter> xWhere);
		Task<int> CountPendientesActorAsync(int corrEmpresa, string login);
		Task<List<string>> GetLoginsJefesUnidadMovimientoAsync(int corrEmpresa, int corrMovimiento);

		/// <summary>
		/// Creador de la requisición origen y jefe de la unidad solicitante.
		/// Si no hay requisición ligada, devuelve el jefe de la unidad del movimiento.
		/// </summary>
		Task<List<string>> GetLoginsSeguimientoRequisicionMovimientoAsync(int corrEmpresa, int corrMovimiento);

		/// <summary>JU, JI o creador y observadores (defecto + requisición) del movimiento.</summary>
		Task<SC_MOVIMIENTO_AUDIENCIA_NOTIF_DTO> GetAudienciaNotificacionMovimientoAsync(int corrEmpresa, int corrMovimiento);
		// Qué hace: define el contrato para ejecutar el SP de contratación a empleado.
		// Cómo lo hace: recibe parámetros de empresa y movimiento para invocar PRAL_MTTO_SC_CONTRATAR_CANDIDATO_A_EMPLEADO.
		Task<CResult> ContratarEmpleadoAsync(SC_MOVIMIENTO_PERSONALParam Data, string vLOGIN_SISTEMA, string vESTACION);

		/// <summary>Contexto SEG_FLUJO → GEN_NOTIFICACION tras Autoriza (DIRECTO).</summary>
		Task<SC_MOVIMIENTO_FLUJO_NOTIF_DTO> GetContextoNotificacionFlujoAsync(int corrEmpresa, int corrMovimiento);
	}
}
