using System.Threading.Tasks;
using eFramework.Core;
using SGUEES.Models;

namespace SGUEES.Services
{
    // Qué hace: define el contrato del servicio de mantenimiento de tipo de planilla.
    public interface IPLA_TIPO_PLANILLAService
    {
        // Qué hace: lista tipos de planilla de la empresa.
        Task<CResult> GetAllAsync(PLA_TIPO_PLANILLAParam xWhere);
        // Qué hace: obtiene un tipo de planilla por filtros.
        Task<CResult> GetAsync(PLA_TIPO_PLANILLAParam xWhere);
        // Qué hace: crea un tipo de planilla tras validar datos y unicidad.
        Task<CResult> CreateAsync(PLA_TIPO_PLANILLATable Data, string vLOGIN_SISTEMA, string vESTACION);
        // Qué hace: actualiza un tipo de planilla existente.
        Task<CResult> UpdateAsync(PLA_TIPO_PLANILLATable Data, string vLOGIN_SISTEMA, string vESTACION);
        // Qué hace: elimina un tipo de planilla si no tiene dependencias.
        Task<CResult> DeleteAsync(PLA_TIPO_PLANILLATable Data, string vLOGIN_SISTEMA, string vESTACION);
    }
}
