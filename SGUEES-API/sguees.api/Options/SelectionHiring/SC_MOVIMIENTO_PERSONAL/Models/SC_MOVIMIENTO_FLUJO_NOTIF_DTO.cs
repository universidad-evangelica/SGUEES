using System.Collections.Generic;

namespace SGUEES.Models
{
	/// <summary>
	/// DTO para mapear SEG_FLUJO → GEN_NOTIFICACION tras Autoriza (origen DIRECTO).
	/// </summary>
	public class SC_MOVIMIENTO_FLUJO_NOTIF_DTO
	{
		public int CORR_MOVIMIENTO_PERSONAL { get; set; }
		public string NOMBRE_TIPO { get; set; }
		public string NOMBRE_ESTADO { get; set; }
		public string DESCRIPCION_ESTADO { get; set; }
		public string LOGIN_CREADOR { get; set; }
		public List<string> LOGINS_PENDIENTES { get; set; } = new List<string>();
	}

	/// <summary>
	/// JU, JI, creador y observadores de la requisición ligada a un movimiento.
	/// Sin requisición, JU y creador salen de la unidad y de USUARIO_CREA del movimiento.
	/// </summary>
	public class SC_MOVIMIENTO_AUDIENCIA_NOTIF_DTO
	{
		public string LOGIN_CREADOR { get; set; }
		public List<string> LOGINS_JU { get; set; } = new List<string>();
		public List<string> LOGINS_JI { get; set; } = new List<string>();
		public List<string> LOGINS_OBSERVADOR { get; set; } = new List<string>();
	}
}
