using eFramework.Data;

namespace SGUEES.Models
{
    // Qué hace: agrupa los filtros de los rangos de una tabla de renta.
    public class PLA_TABLA_RENTA_DETAParam : BaseParam
    {
        public int CORR_EMPRESA { get; set; }
        public int CORR_TABLA { get; set; }
        public int CORR_RANGO { get; set; }
    }
}
