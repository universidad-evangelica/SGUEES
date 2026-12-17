using eFramework.Data;

namespace sguees.Models;

public class InfraRegistro : BaseEntity
{
    public int CORR_EMPRESA { get; set; }
    public bool ACTIVO { get; set; } = true;
    public byte[] VERSION_REGISTRO { get; set; }
}

public sealed class InfraCategoria : InfraRegistro
{
    public int CORR_CATEGORIA { get; set; }
    public string CODIGO { get; set; }
    public string NOMBRE { get; set; }
    public bool REQUIERE_NIVEL { get; set; }
}

public sealed class InfraInstalacion : InfraRegistro
{
    public int CORR_INFRAESTRUCTURA { get; set; }
    public int CORR_SEDE { get; set; }
    public int CORR_CATEGORIA { get; set; }
    public int? CORR_FACULTAD { get; set; }
    public string NOMBRE_FACULTAD { get; set; }
    public string CODIGO { get; set; }
    public string NOMBRE { get; set; }
    public string UBICACION { get; set; }
    public string OBSERVACION { get; set; }
    public string DISPONIBILIDAD { get; set; } = "DISPONIBLE";
    public string NOMBRE_SEDE { get; set; }
    public string NOMBRE_CATEGORIA { get; set; }
    public bool REQUIERE_NIVEL { get; set; }
    public int CANT_NIVELES { get; set; }
    public int CANT_AULAS { get; set; }
}

public sealed class InfraNivel : InfraRegistro
{
    public int CORR_NIVEL { get; set; }
    public int CORR_INFRAESTRUCTURA { get; set; }
    public int CORR_SEDE { get; set; }
    public int NUMERO { get; set; }
    public string NOMBRE { get; set; }
    public string NOMBRE_INSTALACION { get; set; }
    public int CANT_AULAS { get; set; }
}

public sealed class InfraAula : InfraRegistro
{
    public int CORR_AULA { get; set; }
    public int CORR_INFRAESTRUCTURA { get; set; }
    public int? CORR_NIVEL { get; set; }
    public int CORR_SEDE { get; set; }
    public int CORR_CATEGORIA { get; set; }
    public string CODIGO { get; set; }
    public string NOMBRE { get; set; }
    public int CAPACIDAD { get; set; }
    public string UBICACION { get; set; }
    public string OBSERVACION { get; set; }
    public string DISPONIBILIDAD { get; set; } = "DISPONIBLE";
    public List<int> FACULTADES { get; set; } = new();
    public string FACULTADES_JSON { get; set; }
    public string NOMBRES_FACULTADES { get; set; }
    public string NOMBRE_SEDE { get; set; }
    public string NOMBRE_INSTALACION { get; set; }
    public string NOMBRE_NIVEL { get; set; }
    public string NOMBRE_CATEGORIA { get; set; }
}

public sealed class InfraSede
{
    public int CORR_EMPRESA { get; set; }
    public int CORR_SEDE { get; set; }
    public string NOMBRE_SEDE { get; set; }
    public bool ACTIVO { get; set; }
}

public sealed class InfraFacultad
{
    public int CORR_EMPRESA { get; set; }
    public int CORR_SEDE { get; set; }
    public int CORR_FACULTAD { get; set; }
    public string NOMBRE_FACULTAD { get; set; }
    public bool ACTIVO { get; set; }
}
