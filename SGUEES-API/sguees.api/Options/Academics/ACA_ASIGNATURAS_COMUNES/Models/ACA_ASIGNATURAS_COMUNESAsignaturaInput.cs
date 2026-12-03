namespace sguees.Models
{
    // Qué hace: recibe la acción de asociar o retirar una asignatura concreta de un concepto común.
    // Cómo lo hace: identifica ambos registros y valida el estado solicitado en el servicio.
    public class ACA_ASIGNATURAS_COMUNESAsignaturaInput
    {
        public int CORR_ASIGNATURA_COMUN { get; set; }
        public int CORR_ASIGNATURA { get; set; }
        public bool? ACTIVO { get; set; }
    }
}
