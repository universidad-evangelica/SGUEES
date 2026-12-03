namespace sguees.Models
{
    public class ACA_ASIGNATURAS_COMUNESView : ACA_ASIGNATURAS_COMUNESTable
    {
        public int CANTIDAD_ASIGNATURAS { get; set; }
        public string NOMBRE_PERIODO { get; set; }
        public string NOMBRE_TIPO_PRACTICA { get; set; }
        public bool HABILITA_COBROS_ADICIONALES { get; set; }
        public string USUARIO_CREA { get; set; }
        public string ESTACION_CREA { get; set; }
        public DateTime FECHA_CREA { get; set; }
        public string USUARIO_ACTU { get; set; }
        public string ESTACION_ACTU { get; set; }
        public DateTime? FECHA_ACTU { get; set; }
    }
}
