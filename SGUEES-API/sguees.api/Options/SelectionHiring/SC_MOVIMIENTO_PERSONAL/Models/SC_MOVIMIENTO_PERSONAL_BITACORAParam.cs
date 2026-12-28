using eFramework.Data;

namespace SGUEES.Models
{
	public class SC_MOVIMIENTO_PERSONAL_BITACORAParam : BaseParam
	{
		public int CORR_EMPRESA { get; set; }
		public int CORR_MOVIMIENTO_PERSONAL { get; set; }
		public int CORR_TIPO_DOCUMENTO { get; set; }
		public string LOGIN_SISTEMA { get; set; }
	}
}
