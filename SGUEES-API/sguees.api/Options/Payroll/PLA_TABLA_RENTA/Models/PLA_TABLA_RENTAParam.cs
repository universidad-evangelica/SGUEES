using eFramework.Data;

namespace SGUEES.Models
{
    // Qué hace: agrupa los parámetros de consulta del catálogo de tablas de renta.
    public class PLA_TABLA_RENTAParam : BaseParam
    {
        public int CORR_EMPRESA { get; set; }
        public int CORR_TABLA { get; set; }
        public string NOMBRE_TABLA { get; set; }
        public string CLASE_RENTA { get; set; }
        public int? CORR_RUBRO_RENTA { get; set; }
    }
}
