using eFramework.Data;

namespace sguees.Models
{
    public class ACA_ASIGNATURAS_COMUNESTable : BaseEntity
    {
        public int CORR_ASIGNATURA_COMUN { get; set; }
        public int CORR_EMPRESA { get; set; }
        public string CODIGO_ASIGNATURA_COMUN { get; set; }
        public string ALIAS { get; set; }
        public string NOMBRE_ASIGNATURA_COMUN { get; set; }
        public decimal? UNIDADES_VALORATIVAS { get; set; }
        public DateTime? FECHA_APERTURA { get; set; }
        public int CORR_PERIODO_CURSO { get; set; }
        public int? CORR_TIPO_PRACTICA { get; set; }
        public bool ACTIVO { get; set; }
    }
}
