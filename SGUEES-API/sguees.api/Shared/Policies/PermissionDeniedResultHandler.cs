using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authorization.Policy;
using Microsoft.AspNetCore.Http;

namespace sguees.api.Policies
{
    /// <summary>Returns a readable message when an authenticated user lacks an option permission.</summary>
    public sealed class PermissionDeniedResultHandler : IAuthorizationMiddlewareResultHandler
    {
        private readonly AuthorizationMiddlewareResultHandler _defaultHandler = new();

        public async Task HandleAsync(
            RequestDelegate next,
            HttpContext context,
            AuthorizationPolicy policy,
            PolicyAuthorizationResult authorizeResult)
        {
            if (!authorizeResult.Forbidden || context.User.Identity?.IsAuthenticated != true)
            {
                await _defaultHandler.HandleAsync(next, context, policy, authorizeResult);
                return;
            }

            var missingPermission = authorizeResult.AuthorizationFailure?.FailedRequirements
                .OfType<HasScopeRequirement>()
                .Select(requirement => requirement.PolicyValue)
                .FirstOrDefault();
            var message = missingPermission switch
            {
                "U" => "No tiene permisos para modificar.",
                "D" => "No tiene permisos para eliminar.",
                "P" => "No tiene permisos para imprimir.",
                "C" => "No tiene permisos para crear.",
                _ => "No tiene permisos para realizar esta acción."
            };

            context.Response.StatusCode = StatusCodes.Status403Forbidden;
            context.Response.ContentType = "application/json; charset=utf-8";
            await context.Response.WriteAsync(JsonSerializer.Serialize(new { ErrorMessage = message }));
        }
    }
}
