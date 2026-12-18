using eFramework.Data;
namespace sguees.Models;

public sealed class OfertaCatalogo
{
    public int ID { get; set; }
    public string NOMBRE { get; set; }
    public DateTime? FECHA_INICIO { get; set; }
    public DateTime? FECHA_FIN { get; set; }
    public int? DURACION_MESES { get; set; }
    public string NOMBRE_PERIODO { get; set; }
    public int? CORR_MODALIDAD { get; set; }
    public string NOMBRE_ASIGNATURA_COMUN { get; set; }
    public string CODIGO_ASIGNATURA_COMUN { get; set; }
    public string NOMBRE_PERIODO_COMUN { get; set; }
    public int? DURACION_MESES_COMUN { get; set; }
    public bool? ACTIVO_ASIGNATURA_COMUN { get; set; }
    public string NOMBRE_MODALIDAD { get; set; }
    public int? CAPACIDAD { get; set; }
}
public sealed class OfertaFiltro
{
    public int SEDE { get; set; }
    public int ANIO { get; set; }
    public int CICLO { get; set; }
    public int FACULTAD { get; set; }
    public int CARRERA { get; set; }
    public int ASIGNATURA { get; set; }
}
public class OfertaAcademica : BaseEntity
{
    public int CORR_EMPRESA { get; set; }
    public int CORR_OFERTA { get; set; }
    public int CORR_CICLO_ACADEMICO { get; set; }
    public int CORR_SEDE { get; set; }
    public int CORR_ASIGNATURA { get; set; }
    public int CORR_AULA { get; set; }
    public int? CUPO { get; set; }
    public DateTime FECHA_INICIO { get; set; }
    public DateTime FECHA_FIN { get; set; }
    public bool ACTIVO { get; set; }
    public byte[] VERSION_REGISTRO { get; set; }
    public int ANIO { get; set; }
    public int NUMERO_PERIODO { get; set; }
    public string NOMBRE_AREA { get; set; }
    public int CORR_CARRERA { get; set; }
    public int CORR_FACULTAD { get; set; }
    public string NOMBRE_CARRERA { get; set; }
    public string NOMBRE_FACULTAD { get; set; }
    public string CODIGO_ASIGNATURA { get; set; }
    public string NOMBRE_ASIGNATURA { get; set; }
    public string NOMBRE_ASIGNATURA_COMUN { get; set; }
    public string CODIGO_ASIGNATURA_COMUN { get; set; }
    public string NOMBRE_PERIODO_COMUN { get; set; }
    public int? DURACION_MESES_COMUN { get; set; }
    public bool? ACTIVO_ASIGNATURA_COMUN { get; set; }
    public string NOMBRE_MODALIDAD { get; set; }
    public string NOMBRE_PERIODO { get; set; }
    public int DURACION_MESES { get; set; }
    public string NOMBRE_AULA { get; set; }
    public int CANT_HORARIOS { get; set; }
    public int CANT_COMPARTIDAS { get; set; }
}
public sealed class OfertaHorario
{
    public int? CORR_EMPLEADO { get; set; }
    public string NOMBRE_PROFESOR { get; set; }
    public string CODIGO_EMPLEADO { get; set; }
    public int DIA { get; set; }
    public TimeSpan HORA_INICIO { get; set; }
    public TimeSpan HORA_FIN { get; set; }
    public int? CORR_AULA { get; set; }
}
public sealed class OfertaCompartida { public int CORR_ASIGNATURA { get; set; } }
public sealed class OfertaAcademicaInput : OfertaAcademica
{
    public List<OfertaHorario> HORARIOS { get; set; } = new();
    public List<int> COMPARTIDAS { get; set; } = new();
}
public sealed class OfertaAcademicaDetalle
{
    public OfertaAcademica Oferta { get; set; }
    public List<OfertaHorario> Horarios { get; set; }
    public List<OfertaCompartida> Compartidas { get; set; }
}
