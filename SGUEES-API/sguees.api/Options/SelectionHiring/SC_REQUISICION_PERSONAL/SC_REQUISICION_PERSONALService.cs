using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using eFramework.Core;
using sguees.Models;
using sguees.Services;
using SGUEES.Models;
using SGUEES.Repositories;
using System.Data;

namespace SGUEES.Services
{
    public class SC_REQUISICION_PERSONALService : ISC_REQUISICION_PERSONALService
    {
        private readonly ISC_REQUISICION_PERSONALRepository _repo;
        private readonly IGEN_NOTIFICACIONService _notificacion;
        private readonly ISC_REQUISICION_OBSERVADORESService _observadores;

        public SC_REQUISICION_PERSONALService(
            ISC_REQUISICION_PERSONALRepository repo,
            IGEN_NOTIFICACIONService notificacion,
            ISC_REQUISICION_OBSERVADORESService observadores)
        {
            _repo = repo;
            _notificacion = notificacion ?? throw new ArgumentNullException(nameof(notificacion));
            _observadores = observadores ?? throw new ArgumentNullException(nameof(observadores));
        }

        /// <summary>
        /// Listado de sc-requisicion-personal: solo lo visible para el login
        /// (unidades + observadores DEFECTO/REQUISICION vía PRAL_DATA_SC_REQUISICION_PERSONAL).
        /// </summary>
        public async Task<CResult> GetAllAsync(SC_REQUISICION_PERSONALParam xWhere)
        {
            var login = (xWhere?.LOGIN_SISTEMA ?? string.Empty).Trim();
            if (string.IsNullOrEmpty(login))
            {
                return new CResult
                {
                    Data = new List<SC_REQUISICION_PERSONALView>(),
                    Result = true,
                    RowsAffected = 0,
                    CodeHelper = 0,
                    ErrorCode = 0,
                    ErrorMessage = "",
                    ErrorSource = "",
                };
            }

            var p = new List<CParameter>
            {
                new CParameter() { ParameterName = "CORR_EMPRESA", Value = xWhere.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
                new CParameter() { ParameterName = "LOGIN_SISTEMA", Value = login, DbType = System.Data.DbType.String },
            };

            return await _repo.GetAllVisibleAsync(p);
        }

        // Qué hace: Retorna las requisiciones disponibles (Aprobadas a Parcial Cubierta: 5..10) con vacantes pendientes de cubrir para el selector de solicitud de empleo.
        // Cómo lo hace: Consulta las requisiciones de la empresa, filtra aquellas con CORR_ESTADO_REQUISICION entre 5 y 10 y donde PLAZAS_CUBIERTAS sea menor a CANTIDAD_PLAZAS, ordenándolas por fecha descendente.
        public async Task<CResult> GetAllForSolicitudEmpleoAsync(SC_REQUISICION_PERSONALParam xWhere)
        {
            var p = new List<CParameter>
            {
                new CParameter() { ParameterName = "CORR_EMPRESA", Value = xWhere.CORR_EMPRESA, DbType = System.Data.DbType.Int32 },
            };

            var resultado = await _repo.GetAllAsync(p);
            if (resultado.Result && resultado.Data is IEnumerable<SC_REQUISICION_PERSONALView> lista)
            {
                resultado.Data = lista
                    .Where(r => (r.CORR_ESTADO_REQUISICION >= 5 && r.CORR_ESTADO_REQUISICION <= 10)
                             && (r.CANTIDAD_PLAZAS <= 0 || r.PLAZAS_CUBIERTAS < r.CANTIDAD_PLAZAS))
                    .OrderByDescending(r => r.FECHA_REQUISICION)
                    .ThenByDescending(r => r.CORR_REQUISICION_PERSONAL)
                    .ToList();
            }

            return resultado;
        }

        public async Task<CResult> GetAsync(SC_REQUISICION_PERSONALParam xWhere)
        {
            var p = new List<CParameter>
            {
                new CParameter() {ParameterName="CORR_EMPRESA",Value=xWhere.CORR_EMPRESA,DbType=System.Data.DbType.Int32},
                new CParameter() {ParameterName="CORR_REQUISICION_PERSONAL",Value=xWhere.CORR_REQUISICION_PERSONAL,DbType=System.Data.DbType.Int32},
            };

            return await _repo.GetAsync(p);
        }

        public async Task<CResult> CreateAsync(SC_REQUISICION_PERSONALTable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            return await _repo.CreateAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        public async Task<CResult> UpdateAsync(SC_REQUISICION_PERSONALTable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            return await _repo.UpdateAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        public async Task<CResult> DeleteAsync(SC_REQUISICION_PERSONALTable Data, string vLOGIN_SISTEMA, string vESTACION)
        {
            return await _repo.DeleteAsync(Data, vLOGIN_SISTEMA, vESTACION);
        }

        //fUNCION PARA TRAER BITACORA DE SEG_FLUJO_BITACORA
        public async Task<CResult> GetAllAsyncBitacoraByCORR_REQUISICION(SC_REQUISICION_PERSONAL_BITACORAParam xWhere)
        {
            var p = new List<CParameter>
            {
                //new CParameter() {ParameterName="CORR_EMPRESA",Value=xWhere.CORR_EMPRESA,DbType=System.Data.DbType.Int32},
                new CParameter() {ParameterName="CORR_TIPO_DOCUMENTO",Value=xWhere.CORR_TIPO_DOCUMENTO,DbType=System.Data.DbType.Int32},
                new CParameter() {ParameterName="CORR_DOCUMENTO",Value=xWhere.CORR_REQUISICION_PERSONAL,DbType=System.Data.DbType.Int32},
            };

            return await _repo.GetAllAsyncBitacoraByCORR_REQUISICION(p);
        }

        /// <summary>
        /// Consulta candidatos por empresa y requisición.
        /// Las reglas de estado y actividad se aplican en la vista SQL.
        /// </summary>
        public async Task<CResult> GetAllAsyncCandidatosByCORR_REQUISICION(
            SC_REQUISICION_PERSONAL_CANDIDATOParam xWhere)
        {
            var p = new List<CParameter>
            {
                new CParameter()
                {
                    ParameterName = "CORR_EMPRESA",
                    Value = xWhere.CORR_EMPRESA,
                    DbType = System.Data.DbType.Int32
                },
                new CParameter()
                {
                    ParameterName = "CORR_REQUISICION_PERSONAL",
                    Value = xWhere.CORR_REQUISICION_PERSONAL,
                    DbType = System.Data.DbType.Int32
                },
            };

            return await _repo.GetAllAsyncCandidatosByCORR_REQUISICION(p);
        }

        /// <summary>
        /// Ejecuta operación de flujo de la requisición (Enviar/Aprobar/Devolver/Rechazar).
        /// La unidad del circuito es el puesto del creador, no CORR_UNIDAD del documento.
        /// </summary>
        public async Task<CResult> AutorizaAsync(SC_REQUISICION_PERSONAL_AUTORIZAParam Data, string vLOGIN_SISTEMA)
        {
            if (Data == null)
            {
                return ValidationError("No se recibieron datos para autorizar la requisicion.");
            }

            if (Data.CORR_EMPRESA <= 0)
            {
                return ValidationError("No se pudo identificar la empresa de la sesion.");
            }

            if (Data.CORR_REQUISICION_PERSONAL <= 0)
            {
                return ValidationError("Debe indicar la requisicion de personal.");
            }

            if (Data.OPERACION < 1 || Data.OPERACION > 5)
            {
                return ValidationError("Operacion invalida. Use 1=GUARDAR, 2=ENVIAR, 3=APROBAR, 4=DEVOLVER, 5=RECHAZAR.");
            }

            if (string.IsNullOrWhiteSpace(vLOGIN_SISTEMA))
            {
                return ValidationError("No se pudo identificar el usuario de sesion.");
            }

            if (string.IsNullOrWhiteSpace(Data.OBSERVACION))
            {
                Data.OBSERVACION = Data.OPERACION switch
                {
                    1 => "Se guardó la requisición en borrador.",
                    2 => "Se envió la requisición de personal a aprobación.",
                    3 => "Se aprobó la requisición.",
                    4 => "Se devolvió la requisición.",
                    5 => "Se rechazó la requisición.",
                    _ => "Se registró una acción en el flujo de la requisición.",
                };
            }
            else
            {
                Data.OBSERVACION = Data.OBSERVACION.Trim();
            }

            if (Data.OPERACION == 1 || Data.OPERACION == 2)
            {
                var unidad = await _repo.ResolverUnidadCreadorAsync(
                    Data.CORR_EMPRESA,
                    Data.CORR_REQUISICION_PERSONAL,
                    vLOGIN_SISTEMA.Trim());
                if (unidad <= 0)
                {
                    return ValidationError("No se encontró la unidad del puesto del creador. El flujo la usa para ubicar los niveles de aprobación.");
                }

                Data.CORR_UNIDAD_DOCUMENTO = unidad;
            }
            else
            {
                Data.CORR_UNIDAD_DOCUMENTO = null;
            }

            var login = vLOGIN_SISTEMA.Trim();
            var resultado = await _repo.AutorizaAsync(Data, login);
            if (!resultado.Result || Data.OPERACION < 2 || Data.OPERACION > 5)
            {
                return resultado;
            }

            // Best-effort: el flujo ya persistió; SignalR no debe tumbar Autoriza.
            try
            {
                await NotificarDesdeFlujoAsync(Data, login);
            }
            catch
            {
                // Persistencia de flujo ya confirmada.
            }

            return resultado;
        }

        /// <summary>
        /// Mapea SEG_FLUJO → GEN_NOTIFICACION:
        /// título = Nombre tipo + #corr + Estado; mensaje = Descripción del estado.
        /// Aprobado JU: pendientes (GG) + creador + observadores.
        /// Aprobado GG con creador JU: solo creador + observadores.
        /// Aprobado GG: JU + JI o creador + observadores.
        /// Enviar, devolver, rechazar y Aprobado JI conservan la audiencia anterior.
        /// Siempre se excluye al actor.
        /// </summary>
        private async Task NotificarDesdeFlujoAsync(SC_REQUISICION_PERSONAL_AUTORIZAParam data, string loginActor)
        {
            var dto = await _repo.GetContextoNotificacionFlujoAsync(
                data.CORR_EMPRESA,
                data.CORR_REQUISICION_PERSONAL,
                loginActor);

            if (dto == null)
            {
                return;
            }

            var corrReq = dto.CORR_REQUISICION_PERSONAL > 0
                ? dto.CORR_REQUISICION_PERSONAL
                : data.CORR_REQUISICION_PERSONAL;

            var nombreTipo = string.IsNullOrWhiteSpace(dto.NOMBRE_TIPO)
                ? "Requisición de personal"
                : dto.NOMBRE_TIPO.Trim();
            var nombreEstado = string.IsNullOrWhiteSpace(dto.NOMBRE_ESTADO)
                ? "Actualización de flujo"
                : dto.NOMBRE_ESTADO.Trim();
            var titulo = $"{nombreTipo} #{corrReq} - {nombreEstado}";

            // Qué hace: Construye el cuerpo del mensaje estructurado con Puesto, Unidad y nombre del Jefe aprobador.
            // Cómo lo hace: Agrega las líneas de Puesto y Unidad, y personaliza la descripción reemplazando '(nivel 2)' por ': NombreJefe'.
            var lineasMensaje = new List<string>();
            if (!string.IsNullOrWhiteSpace(dto.NOMBRE_PUESTO))
            {
                lineasMensaje.Add($"Puesto: {dto.NOMBRE_PUESTO}");
            }
            if (!string.IsNullOrWhiteSpace(dto.NOMBRE_UNIDAD))
            {
                lineasMensaje.Add($"Unidad: {dto.NOMBRE_UNIDAD}");
            }

            string accionEstado = dto.DESCRIPCION_ESTADO;
            if (!string.IsNullOrWhiteSpace(accionEstado))
            {
                if (!string.IsNullOrWhiteSpace(dto.NOMBRE_ACTOR))
                {
                    if (accionEstado.Contains("el jefe de la unidad (nivel 2)", StringComparison.OrdinalIgnoreCase))
                    {
                        accionEstado = accionEstado.Replace("el jefe de la unidad (nivel 2)", $"el jefe de la unidad: {dto.NOMBRE_ACTOR}", StringComparison.OrdinalIgnoreCase);
                    }
                    else if (accionEstado.Contains("el jefe inmediato (nivel 1)", StringComparison.OrdinalIgnoreCase))
                    {
                        accionEstado = accionEstado.Replace("el jefe inmediato (nivel 1)", $"el jefe inmediato: {dto.NOMBRE_ACTOR}", StringComparison.OrdinalIgnoreCase);
                    }
                    else if (accionEstado.Contains("gerencia general (nivel 3)", StringComparison.OrdinalIgnoreCase))
                    {
                        accionEstado = accionEstado.Replace("gerencia general (nivel 3)", $"Gerencia General: {dto.NOMBRE_ACTOR}", StringComparison.OrdinalIgnoreCase);
                    }
                }
                lineasMensaje.Add(accionEstado);
            }
            else
            {
                lineasMensaje.Add($"La requisición No.{corrReq} cambió a estado {nombreEstado}.");
            }

            var mensaje = string.Join("\n", lineasMensaje);

            var destinatarios = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            var creador = dto.LOGIN_CREADOR?.Trim();
            var aprobadoJu = data.OPERACION == 3 && EsEstadoAprobadoJu(nombreEstado);
            var aprobadoGg = data.OPERACION == 3 && EsEstadoAprobadoGg(nombreEstado);
            var creadorEsJu = !string.IsNullOrWhiteSpace(creador) && ContieneLogin(dto.LOGINS_JU, creador);

            if (aprobadoJu)
            {
                AgregarLogins(destinatarios, dto.LOGINS_PENDIENTES);
                AgregarLogin(destinatarios, creador);
            }
            else if (aprobadoGg && creadorEsJu)
            {
                // JU creó la requisición y GG la aprueba: solo el creador (ese JU) y los observadores.
                AgregarLogin(destinatarios, creador);
            }
            else if (aprobadoGg)
            {
                AgregarLogins(destinatarios, dto.LOGINS_JU);
                AgregarJiOCreador(destinatarios, dto.LOGINS_JI, dto.LOGINS_JU, creador);
            }
            else if (data.OPERACION != 4 && data.OPERACION != 5)
            {
                AgregarLogins(destinatarios, dto.LOGINS_PENDIENTES);
                AgregarLogin(destinatarios, creador);
                AgregarLogins(destinatarios, dto.LOGINS_JU);
            }
            else
            {
                AgregarLogin(destinatarios, creador);
                AgregarLogins(destinatarios, dto.LOGINS_JU);
            }

            // No notificar al mismo usuario que acaba de ejecutar la acción.
            destinatarios.Remove(loginActor);

            // Acción de flujo → bandeja TH/Actores según unidad del receptor (+ corr/tipo para resaltar).
            foreach (var loginDestino in destinatarios)
            {
                var urlDestino = await _notificacion.ResolverUrlBandejaTareaAsync(
                    data.CORR_EMPRESA,
                    loginDestino,
                    corrReq,
                    "REQUISICION");

                await _notificacion.NotificarUsuarioAsync(
                    corrEmpresa: data.CORR_EMPRESA,
                    loginDestino: loginDestino,
                    titulo: titulo,
                    mensaje: mensaje,
                    urlDestino: urlDestino,
                    usuarioCrea: loginActor,
                    estacionCrea: "API");
            }

            // Aprobado JU o GG: observadores (defecto + requisición) que aún no recibieron este aviso.
            if (aprobadoJu || aprobadoGg)
            {
                await NotificarObservadoresJuAGgAsync(
                    data.CORR_EMPRESA,
                    corrReq,
                    titulo,
                    mensaje,
                    loginActor,
                    destinatarios);
            }
        }

        /// <summary>
        /// Observadores defecto + de la requisición → bandeja TH (no documento).
        /// Excluye actor y a quien ya recibió el aviso de esta transición.
        /// </summary>
        private async Task NotificarObservadoresJuAGgAsync(
            int corrEmpresa,
            int corrReq,
            string titulo,
            string mensaje,
            string loginActor,
            HashSet<string> loginsYaNotificados)
        {
            if (corrEmpresa <= 0 || corrReq <= 0)
            {
                return;
            }

            var obsResult = await _observadores.GetAllBy_CORR_REQUISICION_PERSONAL(
                new SC_REQUISICION_OBSERVADORESParam
                {
                    CORR_EMPRESA = corrEmpresa,
                    CORR_REQUISICION_PERSONAL = corrReq,
                });

            if (!obsResult.Result || obsResult.Data == null)
            {
                return;
            }

            IEnumerable<SC_REQUISICION_OBSERVADORESView> filas = obsResult.Data switch
            {
                IEnumerable<SC_REQUISICION_OBSERVADORESView> typed => typed,
                System.Collections.IEnumerable raw => raw.OfType<SC_REQUISICION_OBSERVADORESView>(),
                _ => Enumerable.Empty<SC_REQUISICION_OBSERVADORESView>(),
            };

            var observadores = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            foreach (var row in filas)
            {
                if (row == null || !row.ACTIVO || string.IsNullOrWhiteSpace(row.LOGIN_SISTEMA))
                {
                    continue;
                }

                observadores.Add(row.LOGIN_SISTEMA.Trim());
            }

            observadores.Remove(loginActor);
            foreach (var yaNotificado in loginsYaNotificados ?? Enumerable.Empty<string>())
            {
                observadores.Remove(yaNotificado);
            }

            if (observadores.Count == 0)
            {
                return;
            }

            var urlBandejaTh = await _notificacion.ResolverUrlBandejaThAsync(corrReq, "REQUISICION");

            foreach (var loginDestino in observadores)
            {
                await _notificacion.NotificarUsuarioAsync(
                    corrEmpresa: corrEmpresa,
                    loginDestino: loginDestino,
                    titulo: titulo,
                    mensaje: mensaje,
                    urlDestino: urlBandejaTh,
                    usuarioCrea: loginActor,
                    estacionCrea: "API");
            }
        }

        private static bool EsEstadoAprobadoJu(string nombreEstado)
        {
            if (string.IsNullOrWhiteSpace(nombreEstado))
            {
                return false;
            }

            var n = nombreEstado.Trim();
            return n.Equals("Aprobado JU", StringComparison.OrdinalIgnoreCase)
                || n.Equals("Aprobada JU", StringComparison.OrdinalIgnoreCase);
        }

        private static bool EsEstadoAprobadoGg(string nombreEstado)
        {
            if (string.IsNullOrWhiteSpace(nombreEstado))
            {
                return false;
            }

            var n = nombreEstado.Trim();
            return n.Equals("Aprobado GG", StringComparison.OrdinalIgnoreCase)
                || n.Equals("Aprobada GG", StringComparison.OrdinalIgnoreCase)
                || n.Equals("Aprobada", StringComparison.OrdinalIgnoreCase);
        }

        private static void AgregarLogin(HashSet<string> destinatarios, string login)
        {
            if (!string.IsNullOrWhiteSpace(login))
            {
                destinatarios.Add(login.Trim());
            }
        }

        private static void AgregarLogins(HashSet<string> destinatarios, IEnumerable<string> logins)
        {
            foreach (var login in logins ?? Enumerable.Empty<string>())
            {
                AgregarLogin(destinatarios, login);
            }
        }

        private static bool ContieneLogin(IEnumerable<string> logins, string login)
        {
            if (string.IsNullOrWhiteSpace(login))
            {
                return false;
            }

            foreach (var item in logins ?? Enumerable.Empty<string>())
            {
                if (string.Equals(item?.Trim(), login.Trim(), StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }
            }

            return false;
        }

        /// <summary>
        /// JI distinto del JU. Si no hay un JI aparte, usa el creador de la requisición.
        /// </summary>
        private static void AgregarJiOCreador(
            HashSet<string> destinatarios,
            IEnumerable<string> loginsJi,
            IEnumerable<string> loginsJu,
            string creador)
        {
            var agregoJi = false;
            foreach (var login in loginsJi ?? Enumerable.Empty<string>())
            {
                if (string.IsNullOrWhiteSpace(login) || ContieneLogin(loginsJu, login))
                {
                    continue;
                }

                destinatarios.Add(login.Trim());
                agregoJi = true;
            }

            if (!agregoJi)
            {
                AgregarLogin(destinatarios, creador);
            }
        }

        private static CResult ValidationError(string message)
        {
            return new CResult
            {
                Data = null,
                Result = false,
                RowsAffected = 0,
                CodeHelper = 0,
                ErrorCode = 4101,
                ErrorMessage = message,
                ErrorSource = "SC_REQUISICION_PERSONALService",
            };
        }

    }
}
