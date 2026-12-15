using System;

namespace SGUEES.Models
{
    // Qué hace: representa una fila leída desde V_PLA_TABLA_RENTA.
    public class PLA_TABLA_RENTAView
    {
        public int CORR_EMPRESA { get; set; }
        public int CORR_TABLA { get; set; }
        public string NOMBRE_TABLA { get; set; }
        public string CLASE_RENTA { get; set; }
        public string NOMBRE_CLASE_RENTA { get; set; }
        public int? CORR_RUBRO_RENTA { get; set; }
        public string NOMBRE_RUBRO { get; set; }
        public string USUARIO_CREA { get; set; }
        public DateTime? FECHA_CREA { get; set; }
        public string ESTACION_CREA { get; set; }
        public string USUARIO_ACTU { get; set; }
        public DateTime? FECHA_ACTU { get; set; }
        public string ESTACION_ACTU { get; set; }
    }
}
