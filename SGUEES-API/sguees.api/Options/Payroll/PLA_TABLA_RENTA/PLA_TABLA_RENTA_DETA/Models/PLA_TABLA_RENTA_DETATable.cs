using System;

namespace SGUEES.Models
{
    // Qué hace: representa la entidad de escritura de PLA_TABLA_RENTA_DETA.
    public class PLA_TABLA_RENTA_DETATable : eFramework.Data.BaseEntity
    {
        public int CORR_EMPRESA { get; set; }
        public int CORR_TABLA { get; set; }
        public int CORR_RANGO { get; set; }
        public decimal MONTO_INICIAL { get; set; }
        public decimal MONTO_FINAL { get; set; }
        public decimal MONTO_RETENCION { get; set; }
        public decimal POR_RETENCION { get; set; }
        public decimal MONTO_EXCEDENTE { get; set; }
    }
}
