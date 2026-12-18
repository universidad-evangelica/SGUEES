using System.Collections.Generic;
using System.Threading.Tasks;
using eFramework.Core;
using eFramework.Data;
using SGUEES.Models;

namespace SGUEES.Services
{
	public interface ISC_MOVIMIENTO_PERSONALService
	{
		Task<CResult> GetAllAsync(SC_MOVIMIENTO_PERSONALParam xWhere);
		Task<CResult> GetAsync(SC_MOVIMIENTO_PERSONALParam xWhere);
		Task<CResult> CreateAsync(SC_MOVIMIENTO_PERSONALTable Data, string vLOGIN_SISTEMA, string vESTACION);
		Task<CResult> UpdateAsync(SC_MOVIMIENTO_PERSONALTable Data, string vLOGIN_SISTEMA, string vESTACION);
		Task<CResult> DeleteAsync(SC_MOVIMIENTO_PERSONALTable Data, string vLOGIN_SISTEMA, string vESTACION);
		Task<CResult> AutorizaAsync(SC_MOVIMIENTO_PERSONAL_AUTORIZAParam Data, string vLOGIN_SISTEMA);
		Task<CResult> ProcesarAsync(SC_MOVIMIENTO_PERSONAL_PROCESAParam Data, string vLOGIN_SISTEMA, string vESTACION);
		Task<CResult> ConfirmarAsync(SC_MOVIMIENTO_PERSONAL_CONFIRMAParam Data, string vLOGIN_SISTEMA, string vESTACION);
		Task<CResult> ConfirmarDesdeBandejaTHAsync(SC_MOVIMIENTO_PERSONAL_CONFIRMAParam Data, string vLOGIN_SISTEMA, string vESTACION);
		Task<CResult> GetBitacoraAsync(SC_MOVIMIENTO_PERSONAL_BITACORAParam xWhere);
		Task<CResult> GetUnidadesUsuarioAsync(SC_MOVIMIENTO_PERSONALParam xWhere);
		Task<CResult> GetPuestosByUnidadAsync(SC_MOVIMIENTO_PERSONALParam xWhere);
		Task<CResult> GetModalidadesAsync(SC_MOVIMIENTO_PERSONALParam xWhere);
		Task<CResult> GetEmpleadosAsync(SC_MOVIMIENTO_PERSONALParam xWhere);
		Task<CResult> GetRequisicionAsociadaAsync(SC_MOVIMIENTO_PERSONALParam xWhere);
		Task<CResult> RegistrarFechaIngresoAsync(SC_MOVIMIENTO_FECHA_INGRESOParam Data, string vLOGIN_SISTEMA, string vESTACION);
		Task<CResult> GetAccionesFlujoAsync(int corrEmpresa, int corrMovimiento, string login);
		Task<CResult> GetAccionesBandejaTHAsync(int corrEmpresa, int corrMovimiento, string login);
		Task<CResult> GetPendientesActorAsync(List<CParameter> xWhere);
		Task<int> CountPendientesActorAsync(int corrEmpresa, string login);
		// Qué hace: contrato de servicio para contratar al candidato.
		// Cómo lo hace: delega la ejecución al repositorio pasando parámetros de auditoría.
		Task<CResult> ContratarEmpleadoAsync(SC_MOVIMIENTO_PERSONALParam Data, string vLOGIN_SISTEMA, string vESTACION);

		// Qué hace: contrata al candidato desde la bandeja TH solo si el usuario pertenece a Talento Humano.
		// Cómo lo hace: valida el ámbito del organigrama y, si procede, ejecuta la contratación.
		Task<CResult> ContratarEmpleadoDesdeBandejaTHAsync(SC_MOVIMIENTO_PERSONALParam Data, string vLOGIN_SISTEMA, string vESTACION);
	}
}
