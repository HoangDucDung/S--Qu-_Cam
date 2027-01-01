using Microsoft.AspNetCore.Http;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Host.Base.Middleware
{
    public class ApplicationMiddleware(RequestDelegate next)
    {
        private readonly RequestDelegate _next = next;

        public async Task InvokeAsync(HttpContext context)
        {
            try
            {
                await _next(context);
            }
            catch (BaseHttpStatusCodeException ex)
            {
                context.Response.StatusCode = (int)ex.StatusCode;
                await context.Response.WriteAsJsonAsync(new
                {
                    errorcode = ex.ErrorCode,
                    message = ex.Message
                });
            }
            catch (Exception)
            {
                throw;
            }
        }
    }
}
