namespace sguees.Models
{
    public sealed class ACA_PLAN_ESTRUCTURAInput
    {
        public int CORR_PLAN_ACADEMICO { get; set; }
        public string ACCION { get; set; }
        public byte[] VERSION { get; set; }
        public int CORR_NIVEL_PLAN { get; set; }
        public string NOMBRE_NIVEL { get; set; }
        public int ORDEN { get; set; }
        public int CORR_ASIGNATURA { get; set; }
        public int SECUENCIA { get; set; }
        public int CORR_CICLO_ACADEMICO { get; set; }
        public int CORR_SEDE { get; set; }
        public bool ACTIVO { get; set; } = true;
    }
    public sealed class ACA_PLAN_LISTADOView : ACA_PLANES_ACADEMICOSView
    {
        public string NOMBRE_CARRERA { get; set; }
        public int CORR_FACULTAD { get; set; }
        public string NOMBRE_FACULTAD { get; set; }
        public int CORR_AREA_ACADEMICA { get; set; }
        public int CANTIDAD_CICLOS_ACTIVOS { get; set; }
        public int CANTIDAD_NIVELES { get; set; }
        public int CANTIDAD_ASIGNATURAS { get; set; }
    }
    public sealed class ACA_PLAN_CICLO_CATALOGOView
    {
        public int CORR_CICLO_ACADEMICO { get; set; }
        public int CORR_AREA_ACADEMICA { get; set; }
        public string NOMBRE_AREA { get; set; }
        public short ANIO { get; set; }
        public byte NUMERO_PERIODO { get; set; }
        public string ESTADO { get; set; }
    }
    public sealed class ACA_PLAN_CICLO_CARRERAView
    {
        public int CORR_CICLO_ACADEMICO { get; set; }
        public int CORR_CARRERA { get; set; }
    }
    public sealed class ACA_PLAN_CARRERAView
    {
        public int CORR_CARRERA { get; set; }
        public string NOMBRE_CARRERA { get; set; }
        public int CORR_FACULTAD { get; set; }
        public string NOMBRE_FACULTAD { get; set; }
        public int CORR_AREA_ACADEMICA { get; set; }
        public string NOMBRE_AREA { get; set; }
        public bool ACTIVO { get; set; }
    }
    public sealed class ACA_PLAN_ESTRUCTURA_CABECERAView
    {
        public int CORR_PLAN_ACADEMICO { get; set; }
        public int CORR_CARRERA { get; set; }
        public string CODIGO_PLAN { get; set; }
        public bool PLAN_VIGENTE { get; set; }
        public bool EN_USO { get; set; }
        public byte[] VERSION_CURRICULO { get; set; }
    }
    public sealed class ACA_PLAN_NIVELView
    {
        public int CORR_NIVEL_PLAN { get; set; }
        public string NOMBRE_NIVEL { get; set; }
        public int ORDEN { get; set; }
        public bool ACTIVO { get; set; }
        public int ASIGNATURAS { get; set; }
    }
    public sealed class ACA_PLAN_MATERIAView
    {
        public int? CORR_MODALIDAD { get; set; }
        public string NOMBRE_MODALIDAD { get; set; }
        public int CORR_PERIODO_CURSO { get; set; }
        public string NOMBRE_CARRERA { get; set; }
        public bool DE_ESTA_CARRERA { get; set; }
        public bool DISPONIBLE { get; set; }
        public string PLAN_ASIGNADO { get; set; }
        public string MODALIDAD_ASIGNADA { get; set; }
        public string ESTADO_DISPONIBILIDAD { get; set; }
        public string NOMBRE_PERIODO { get; set; }
        public string NOMBRE_TIPO_PRACTICA { get; set; }
        public bool ES_GENERAL { get; set; }
        public int CORR_ASIGNATURA { get; set; }
        public string CODIGO_ASIGNATURA { get; set; }
        public string NOMBRE_ASIGNATURA { get; set; }
        public decimal UNIDADES_VALORATIVAS { get; set; }
        public bool ACTIVO { get; set; }
        public bool ASOCIADA { get; set; }
        public int? CORR_NIVEL_PLAN { get; set; }
        public int? SECUENCIA { get; set; }
    }
    public sealed class ACA_PLAN_CICLO_ACTIVOView
    {
        public int CORR_CICLO_ACADEMICO { get; set; }
        public int CORR_AREA_ACADEMICA { get; set; }
        public string NOMBRE_AREA { get; set; }
        public short ANIO { get; set; }
        public byte NUMERO_PERIODO { get; set; }
        public string ESTADO { get; set; }
        public DateTime FECHA_INICIO { get; set; }
        public DateTime FECHA_FIN { get; set; }
        public DateTime FECHA_INICIO_INSCRIPCION { get; set; }
        public DateTime FECHA_FIN_INSCRIPCION { get; set; }
    }
    public class ACA_PLAN_CICLOView
    {
        public int CORR_CICLO_ACADEMICO { get; set; }
        public int CORR_SEDE { get; set; }
        public string NOMBRE_SEDE { get; set; }
        public short ANIO { get; set; }
        public byte NUMERO_PERIODO { get; set; }
        public string ESTADO { get; set; }
    }
    public sealed class ACA_PLAN_VINCULOView : ACA_PLAN_CICLOView
    {
        public int CORR_NIVEL_PLAN { get; set; }
        public string NOMBRE_NIVEL { get; set; }
        public bool ACTIVO { get; set; }
    }
}
