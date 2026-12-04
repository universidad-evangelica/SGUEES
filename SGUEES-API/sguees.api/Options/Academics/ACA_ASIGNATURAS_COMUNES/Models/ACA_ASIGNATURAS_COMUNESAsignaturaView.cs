namespace sguees.Models
{
    // Qué hace: representa una asignatura concreta y sus datos derivados para el editor de asignaturas comunes.
    // Cómo lo hace: expone carrera, facultad y planes existentes sin duplicar esos datos en el concepto común.
    public class ACA_ASIGNATURAS_COMUNESAsignaturaView
    {
        public int? CORR_ASIGNATURA_COMUN_ASIGNATURA { get; set; }
        public int CORR_ASIGNATURA { get; set; }
        public int CORR_CARRERA { get; set; }
        public int CORR_FACULTAD { get; set; }
        public string NOMBRE_FACULTAD { get; set; }
        public string NOMBRE_CARRERA { get; set; }
        public string CODIGO_ASIGNATURA { get; set; }
        public string NOMBRE_ASIGNATURA { get; set; }
        public int CORR_PERIODO_CURSO { get; set; }
        public string NOMBRE_PERIODO { get; set; }
        public bool ACTIVO { get; set; }
        public bool ASOCIADO { get; set; }
        public bool ASIGNADA_A_OTRA_COMUN { get; set; }
        public int CANTIDAD_PLANES { get; set; }
        public string PLANES { get; set; }
    }
}
