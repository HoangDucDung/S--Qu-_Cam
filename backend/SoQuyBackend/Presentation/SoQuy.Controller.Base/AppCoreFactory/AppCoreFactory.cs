using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Models.Commons;
using Project.SoQuy.Host.Base.Middleware;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Http.Clients;
using System.Security.Claims;

namespace SoQuy.Controller.Base.AppCoreFactory
{
    /// <summary>
    /// Class DI factory để tạo các instance của các lớp trong AppCore, giúp tách rời việc khởi tạo và quản lý các đối tượng, đồng thời hỗ trợ việc mở rộng và bảo trì mã nguồn dễ dàng hơn.
    /// </summary>
    public static class AppCoreFactory
    {
        /// <summary>
        /// Đăng ký service cho các lớp trong AppCore, bao gồm các provider hỗ trợ lazy loading và caching
        /// </summary>
        /// <param name="service"></param>
        /// <returns></returns>
        public static IServiceCollection AddBaseAppFactory(this IServiceCollection service)
        {
            service.AddHttpContextAccessor();
            service.AddScoped<ICachedServiceProviderBase, CachedServiceProviderBase>();
            service.AddScoped<ILazyloadProvider, LazyloadProvider>();
            service.AddHttpClient<IBaseHttpClient, BaseHttpClient>();

            // Đăng ký lấy UserContext từ HttpContext, giúp truy cập thông tin người dùng hiện tại một cách dễ dàng trong các lớp khác nhau của ứng dụng.
            service.AddScoped(sp =>
            {
                var httpContext = sp.GetRequiredService<IHttpContextAccessor>().HttpContext;
                var user = httpContext?.User;

                return new UserContext
                {
                    UserId = Guid.TryParse(user?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : Guid.Empty,
                    Email = user?.FindFirstValue(ClaimTypes.Email) ?? string.Empty,
                    Role = user?.FindFirstValue(ClaimTypes.Role) ?? string.Empty,
                    FullName = user?.FindFirstValue(ClaimTypes.Name) ?? string.Empty,
                };
            });

            return service;
        }

        /// <summary>
        /// Cấu hình middeware cho ứng dụng.
        /// </summary>
        /// <param name="builder"></param>
        /// <returns></returns>
        public static IApplicationBuilder MiddlewareRegistration(this IApplicationBuilder builder)
        {
            builder.UseMiddleware<ApplicationMiddleware>();

            return builder;
        }
    }
}
