// Qué hace: aplica las reglas de negocio del catálogo tipo de planilla antes de llamar al repositorio.
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using eFramework.Core;
using SGUEES.Models;
using SGUEES.Repositories;

namespace SGUEES.Services
{
    // Qué hace: valida los datos de tipo de planilla y coordina su persistencia con el repositorio.
    public class PLA_TIPO_PLANILLAService : IPLA_TIPO_PLANILLAService
    {
        private readonly IPLA_TIPO_PLANILLARepository _repo;

        public PLA_TIPO_PLANILLAService(IPLA_TIPO_PLANILLARepository repo)
        {
            _repo = repo;
        }

        // Qué hace: lista los tipos de planilla según los filtros recibidos.
        // Cómo: llama a GetAllAsync del repositorio con los parámetros armados en BuildParameters.
        public async Task<CResult> GetAllAsync(PLA_TIPO_PLANILLAParam xWhere)
        {
            return await _repo.GetAllAsync(BuildParameters(xWhere));
        }

        // Qué hace: obtiene un tipo de planilla por su correlativo.
        // Cómo: llama a GetAsync del repositorio con CORR_EMPRESA y CORR_TIPO_PLANILLA.
        public async Task<CResult> GetAsync(PLA_TIPO_PLANILLAParam xWhere)
        {
            var p = new List<CParameter>
            {
                new CParameter() { ParameterName = "CORR_EMPRESA", Value = xWhere.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
                new CParameter() { ParameterName = "CORR_TIPO_PLANILLA", Value = xWhere.CORR_TIPO_PLANILLA, DbType = System.Data.DbType.Int32 },
            };

            return await _repo.GetAsync(p);
        }

        // Qué hace: crea un tipo de planilla nuevo.
        // Cómo: valida empresa, datos y unicidad de nombre; normaliza los campos y llama a CreateAsync del repositorio.
        public async Task<CResult> CreateAsync(PLA_TIPO_PLANILLATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            var empresaError = ValidateEmpresaSesion(Data.CORR_EMPRESA);
            if (empresaError != null)
            {
                return empresaError;
            }

            var validation = Validate(Data);
            if (validation != null)
            {
                return validation;
            }

            NormalizeData(Data);

            var duplicateNombre = await ValidateUniqueNombreAsync(Data, null);
            if (duplicateNombre != null)
            {
                return duplicateNombre;
            }

            return await _repo.CreateAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        // Qué hace: actualiza un tipo de planilla existente.
        // Cómo: valida empresa, datos, llave y unicidad; normaliza los campos y llama a UpdateAsync del repositorio.
        public async Task<CResult> UpdateAsync(PLA_TIPO_PLANILLATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            var empresaError = ValidateEmpresaSesion(Data.CORR_EMPRESA);
            if (empresaError != null)
            {
                return empresaError;
            }

            var validation = Validate(Data);
            if (validation != null)
            {
                return validation;
            }

            if (Data.CORR_TIPO_PLANILLA <= 0)
            {
                return ValidationError("No se pudo identificar el tipo de planilla a actualizar.");
            }

            NormalizeData(Data);

            var duplicateNombre = await ValidateUniqueNombreAsync(Data, Data.CORR_TIPO_PLANILLA);
            if (duplicateNombre != null)
            {
                return duplicateNombre;
            }

            return await _repo.UpdateAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        // Qué hace: elimina un tipo de planilla de la empresa en sesión.
        // Cómo: valida la empresa con ValidateEmpresaSesion y llama a DeleteAsync del repositorio.
        public async Task<CResult> DeleteAsync(PLA_TIPO_PLANILLATable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            var empresaError = ValidateEmpresaSesion(Data.CORR_EMPRESA);
            if (empresaError != null)
            {
                return empresaError;
            }

            return await _repo.DeleteAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        // Qué hace: arma los parámetros de consulta limitados a la empresa actual.
        private static List<CParameter> BuildParameters(PLA_TIPO_PLANILLAParam xWhere)
        {
            return new List<CParameter>
            {
                new CParameter() { ParameterName = "CORR_EMPRESA", Value = xWhere.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
            };
        }

        // Qué hace: recorta textos, vacía opcionales y deja en nulo la partida patronal si no hay selección.
        private static void NormalizeData(PLA_TIPO_PLANILLATable Data)
        {
            Data.NOMBRE_TIPO_PLANILLA = Data.NOMBRE_TIPO_PLANILLA?.Trim();
            Data.NOMBRE_CORTO = EmptyToNull(Data.NOMBRE_CORTO);
            Data.CLASE_PLANILLA = EmptyToNull(Data.CLASE_PLANILLA);
            Data.NOMBRE_REPORTE_PLANILLA = EmptyToNull(Data.NOMBRE_REPORTE_PLANILLA);
            Data.NOMBRE_REPORTE_PLANILLA2 = EmptyToNull(Data.NOMBRE_REPORTE_PLANILLA2);
            Data.NOMBRE_REPORTE_RECIBO = EmptyToNull(Data.NOMBRE_REPORTE_RECIBO);
            if (!Data.CORR_CLASE_PARTIDA_PATRONAL.HasValue || Data.CORR_CLASE_PARTIDA_PATRONAL.Value <= 0)
            {
                Data.CORR_CLASE_PARTIDA_PATRONAL = null;
            }
        }

        // Qué hace: valida los datos obligatorios y las longitudes del tipo de planilla.
        private static CResult Validate(PLA_TIPO_PLANILLATable Data)
        {
            if (Data == null)
            {
                return ValidationError("No se recibieron datos del tipo de planilla.");
            }

            if (string.IsNullOrWhiteSpace(Data.NOMBRE_TIPO_PLANILLA))
            {
                return ValidationError("Debe ingresar el nombre del tipo de planilla.");
            }

            if (Data.NOMBRE_TIPO_PLANILLA.Trim().Length > 100)
            {
                return ValidationError("El nombre del tipo de planilla no puede superar 100 caracteres.");
            }

            if (Data.DIAS_PAGO <= 0)
            {
                return ValidationError("Debe ingresar los días de pago.");
            }

            if (Data.CORR_TABLA_RETENCION <= 0)
            {
                return ValidationError("Debe ingresar la tabla de retención.");
            }

            if (Data.DIVISOR_SALARIO_MENSUAL <= 0)
            {
                return ValidationError("Debe ingresar el divisor de salario mensual.");
            }

            if (!string.IsNullOrWhiteSpace(Data.NOMBRE_CORTO) && Data.NOMBRE_CORTO.Trim().Length > 24)
            {
                return ValidationError("El nombre corto no puede superar 24 caracteres.");
            }

            if (!string.IsNullOrWhiteSpace(Data.CLASE_PLANILLA) && Data.CLASE_PLANILLA.Trim().Length > 4)
            {
                return ValidationError("La clase de planilla no puede superar 4 caracteres.");
            }

            if (!string.IsNullOrWhiteSpace(Data.NOMBRE_REPORTE_PLANILLA) && Data.NOMBRE_REPORTE_PLANILLA.Trim().Length > 50)
            {
                return ValidationError("El reporte de planilla no puede superar 50 caracteres.");
            }

            if (!string.IsNullOrWhiteSpace(Data.NOMBRE_REPORTE_PLANILLA2) && Data.NOMBRE_REPORTE_PLANILLA2.Trim().Length > 50)
            {
                return ValidationError("El reporte de planilla alternativo no puede superar 50 caracteres.");
            }

            if (!string.IsNullOrWhiteSpace(Data.NOMBRE_REPORTE_RECIBO) && Data.NOMBRE_REPORTE_RECIBO.Trim().Length > 50)
            {
                return ValidationError("El reporte de recibo no puede superar 50 caracteres.");
            }

            return null;
        }

        // Qué hace: valida que el nombre no pertenezca a otro registro de la empresa.
        private async Task<CResult> ValidateUniqueNombreAsync(PLA_TIPO_PLANILLATable Data, int? excludeCorr)
        {
            var exists = await _repo.ExistsNombreAsync(
                Data.CORR_EMPRESA,
                Data.NOMBRE_TIPO_PLANILLA,
                excludeCorr ?? 0);

            if (!exists)
            {
                return null;
            }

            var nombre = (Data.NOMBRE_TIPO_PLANILLA ?? string.Empty).Trim();
            return DuplicateWarning(
                $"Ya existe un tipo de planilla con el nombre {nombre}. Escriba otro nombre para continuar.");
        }

        // Qué hace: convierte un texto vacío en nulo después de recortar espacios.
        private static string EmptyToNull(string value)
        {
            var trimmed = value?.Trim();
            return string.IsNullOrEmpty(trimmed) ? null : trimmed;
        }

        // Qué hace: devuelve error controlado cuando la sesión no tiene empresa asignada.
        private static CResult ValidateEmpresaSesion(int corrEmpresa)
        {
            if (corrEmpresa > 0)
            {
                return null;
            }

            return new CResult
            {
                Data = null,
                Result = false,
                CodeHelper = 0,
                ErrorCode = 4100,
                ErrorMessage = "No se pudo guardar el tipo de planilla porque su usuario no tiene una empresa asignada. Solicite que le configuren una empresa por defecto en el sistema.",
                ErrorSource = "[PLA_TIPO_PLANILLAService]",
                RowsAffected = 0
            };
        }

        // Qué hace: arma respuesta controlada de duplicado (ErrorCode 2627 → Warning en el front).
        private static CResult DuplicateWarning(string message)
        {
            return new CResult
            {
                Data = null,
                Result = false,
                CodeHelper = 0,
                ErrorCode = 2627,
                ErrorMessage = message,
                ErrorSource = "[PLA_TIPO_PLANILLAService]",
                RowsAffected = 0
            };
        }

        // Qué hace: construye una respuesta uniforme para errores de validación.
        private static CResult ValidationError(string message)
        {
            return new CResult
            {
                Data = null,
                Result = false,
                CodeHelper = 0,
                ErrorCode = -1,
                ErrorMessage = message,
                ErrorSource = "[PLA_TIPO_PLANILLAService]",
                RowsAffected = 0
            };
        }
    }
}
