using System;

namespace eadmindevprojectmanagement.Models
{
	public class COM_DOCUMENTO_PAGOView
	{
		public int ANIO_PERIODO { get; set; }
		public int MES_PERIODO { get; set; }
		public int CORR_PAGO { get; set; }
		public int CORR_DETA { get; set; }
		public decimal MONTO_DOCUMENTO { get; set; }
		public decimal MONTO_INICIAL { get; set; }
		public decimal MONTO_PAGO { get; set; }
		public decimal MONTO_FINAL { get; set; }
		public decimal MONTO_PAGO_TOTAL { get; set; }
		public DateTime FECHA_SOLICITUD { get; set; }
		public DateTime FECHA_PAGO { get; set; }
		public string ESTADO_PAGO { get; set; }
		public string NOMBRE_ESTADO_PAGO { get; set; }
		public string FORMA_PAGO { get; set; }
		public string NOMBRE_BENEFICIARIO { get; set; }
		public string NOMBRE_PARTIDA { get; set; }
		public string NOMBRE_TIPO_DOC { get; set; }
		public int CORR_CUENTA_BANCO { get; set; }
		public string NOMBRE_CUENTA_BANCO { get; set; }
		public int CORR_DOCUMENTO_CHEQUE { get; set; }
		public string CORRELATIVO { get; set; }
	}
}
