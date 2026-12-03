using System.Text.RegularExpressions;
using eFramework.Core;
using sguees.Models;
using sguees.Repositories;

namespace sguees.Services
{
    public class ACA_ASIGNATURAS_COMUNESService : IACA_ASIGNATURAS_COMUNESService
    {
        private readonly IACA_ASIGNATURAS_COMUNESRepository repository;
        public ACA_ASIGNATURAS_COMUNESService(IACA_ASIGNATURAS_COMUNESRepository repository) { this.repository = repository; }

        private static CResult Error(string message) => new() { Result = false, ErrorCode = 51000, ErrorMessage = message };

        public Task<CResult> GetAllAsync(int empresa)
            => empresa > 0 ? repository.GetAllAsync(empresa) : Task.FromResult(Error("Empresa de sesión requerida."));

        public Task<CResult> GuardarAsync(ACA_ASIGNATURAS_COMUNESTable data, bool update, int empresa, string user, string station)
        {
            if (data == null || empresa <= 0 || string.IsNullOrWhiteSpace(user)
                || (update ? data.CORR_ASIGNATURA_COMUN <= 0 : data.CORR_ASIGNATURA_COMUN != 0))
                return Task.FromResult(Error("Empresa, usuario o identificador inválido."));

            data.CORR_EMPRESA = empresa;
            data.CODIGO_ASIGNATURA_COMUN = data.CODIGO_ASIGNATURA_COMUN?.Trim().ToUpperInvariant();
            data.ALIAS = string.IsNullOrWhiteSpace(data.ALIAS) ? null : data.ALIAS.Trim();
            data.NOMBRE_ASIGNATURA_COMUN = data.NOMBRE_ASIGNATURA_COMUN?.Trim();
            if (!Regex.IsMatch(data.CODIGO_ASIGNATURA_COMUN ?? "", @"^[A-Z0-9_-]{1,30}$"))
                return Task.FromResult(Error("Código obligatorio: máximo 30 caracteres, letras, números, guion o guion bajo; sin espacios."));
            if (string.IsNullOrWhiteSpace(data.NOMBRE_ASIGNATURA_COMUN) || data.NOMBRE_ASIGNATURA_COMUN.Length > 250
                || data.ALIAS?.Length > 60)
                return Task.FromResult(Error("El nombre de la asignatura es obligatorio (máximo 250 caracteres) y el alias no debe superar 60."));
            if (data.CORR_PERIODO_CURSO <= 0 || data.FECHA_APERTURA == null
                || data.FECHA_APERTURA.Value == DateTime.MinValue || !data.UNIDADES_VALORATIVAS.HasValue
                || data.UNIDADES_VALORATIVAS < 0 || data.UNIDADES_VALORATIVAS > 9999.99m
                || decimal.Round(data.UNIDADES_VALORATIVAS.Value, 2) != data.UNIDADES_VALORATIVAS.Value)
                return Task.FromResult(Error("Seleccione período y fecha; ingrese UV entre 0 y 9999.99 con máximo dos decimales."));
            if (data.CORR_TIPO_PRACTICA.HasValue && data.CORR_TIPO_PRACTICA <= 0)
                return Task.FromResult(Error("Seleccione un tipo de práctica válido o deje No aplica."));
            return repository.GuardarAsync(data, user, station);
        }

        // Qué hace: obtiene las variantes curriculares relacionadas al concepto común y las opciones disponibles.
        // Cómo lo hace: valida el ámbito de empresa y consulta las asignaturas concretas con sus planes.
        public Task<CResult> Materias(int empresa, int asignaturaComun)
            => empresa > 0 && asignaturaComun > 0
                ? repository.Materias(empresa, asignaturaComun)
                : Task.FromResult(Error("Empresa y asignatura común requeridas."));

        // Qué hace: valida la asociación entre el concepto común y una asignatura concreta.
        // Cómo lo hace: exige usuario, identificadores válidos y un estado explícito antes de persistir.
        public Task<CResult> AsociarMateria(int empresa, ACA_ASIGNATURAS_COMUNESAsignaturaInput data, string user, string station)
            => empresa > 0 && !string.IsNullOrWhiteSpace(user) && data != null
                && data.CORR_ASIGNATURA_COMUN > 0 && data.CORR_ASIGNATURA > 0 && data.ACTIVO.HasValue
                ? repository.AsociarMateria(empresa, data, user, station)
                : Task.FromResult(Error("Seleccione una asignatura común y una asignatura concreta válidas."));
    }
}
