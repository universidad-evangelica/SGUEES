using eFramework.Data;

namespace SGUEES.Models
{
    // Qué hace: agrupa los parámetros de consulta y filtro del catálogo de tipo de planilla.
    public class PLA_TIPO_PLANILLAParam : BaseParam
    {
        public int CORR_EMPRESA { get; set; }
        public int CORR_TIPO_PLANILLA { get; set; }
        public string BUSQUEDA { get; set; }
        public string NOMBRE_TIPO_PLANILLA { get; set; }
        public string NOMBRE_CORTO { get; set; }
        public int DIAS_PAGO { get; set; }
        public bool? USA_TURNOS { get; set; }
        public int CORR_TABLA_RETENCION { get; set; }
        public bool? CALCULO_MENSUAL { get; set; }
        public decimal DIVISOR_SALARIO_MENSUAL { get; set; }
        public int? CORR_CLASE_PARTIDA_PATRONAL { get; set; }
        public string NOMBRE_CLASE_PARTIDA { get; set; }
        public bool? ES_ADELANTO { get; set; }
        public string NOMBRE_REPORTE_PLANILLA { get; set; }
        public string NOMBRE_REPORTE_RECIBO { get; set; }
        public string CLASE_PLANILLA { get; set; }
        public bool? INCLUIR_RESUMEN_PAGO { get; set; }
        public string NOMBRE_REPORTE_PLANILLA2 { get; set; }
        public bool? CALCULO_MENSUAL_AFP { get; set; }
        public bool? CALCULO_MENSUAL_RENTA { get; set; }
        public bool? CALCULO_MENSUAL_SEGURO_SOCIAL { get; set; }
        public string USUARIO_CREA { get; set; }
        public string FECHA_CREA { get; set; }
        public string ESTACION_CREA { get; set; }
        public string USUARIO_ACTU { get; set; }
        public string FECHA_ACTU { get; set; }
        public string ESTACION_ACTU { get; set; }
        public int PAGE { get; set; } = 1;
        public int PAGE_SIZE { get; set; } = 10;
        public int OPCION_CONSULTA { get; set; } = 0;
        public string DISTINCT_FIELD { get; set; }
        public string HEADER_FILTER_SEARCH { get; set; }
        public string COLUMN_ANYOF_JSON { get; set; }
        public string FILTER_ROW_JSON { get; set; }
        public string COLUMN_EXACT_JSON { get; set; }
        public string SORT_FIELD { get; set; }
        public bool? SORT_DESC { get; set; }
    }
}
