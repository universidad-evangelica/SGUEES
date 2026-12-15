using System;
using eFramework.Data;

namespace SGUEES.Models
{
    // Qué hace: representa la entidad de escritura de la tabla PLA_TIPO_PLANILLA.
    public class PLA_TIPO_PLANILLATable : BaseEntity
    {
        public int CORR_EMPRESA { get; set; }
        public int CORR_TIPO_PLANILLA { get; set; }
        public string NOMBRE_TIPO_PLANILLA { get; set; }
        public int DIAS_PAGO { get; set; }
        public bool USA_TURNOS { get; set; }
        public int CORR_TABLA_RETENCION { get; set; }
        public bool? CALCULO_MENSUAL { get; set; }
        public decimal DIVISOR_SALARIO_MENSUAL { get; set; }
        public int? CORR_CLASE_PARTIDA_PATRONAL { get; set; }
        public bool? ES_ADELANTO { get; set; }
        public string NOMBRE_REPORTE_PLANILLA { get; set; }
        public string NOMBRE_REPORTE_RECIBO { get; set; }
        public string CLASE_PLANILLA { get; set; }
        public bool? INCLUIR_RESUMEN_PAGO { get; set; }
        public string NOMBRE_REPORTE_PLANILLA2 { get; set; }
        public bool? CALCULO_MENSUAL_AFP { get; set; }
        public bool? CALCULO_MENSUAL_RENTA { get; set; }
        public bool? CALCULO_MENSUAL_SEGURO_SOCIAL { get; set; }
        public string NOMBRE_CORTO { get; set; }
        public string USUARIO_CREA { get; set; }
        public DateTime FECHA_CREA { get; set; }
        public string ESTACION_CREA { get; set; }
        public string USUARIO_ACTU { get; set; }
        public DateTime FECHA_ACTU { get; set; }
        public string ESTACION_ACTU { get; set; }
    }
}
