using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Integrations.Google;
using Project.SoQuy.Integration.Google.Services;

namespace Project.SoQuy.Integration.Google
{
    public static class GoogleFactory
    {
        /// <summary>
        /// Đăng nhập Google — kiểm ID token (cần <c>GetGoogleConfig</c>)
        /// </summary>
        public static IServiceCollection AddGoogleFactory(this IServiceCollection services)
        {
            services.AddIdentityTokenValidator();
            services.AddScoped<IGoogleService, GoogleService>();
            return services;
        }
    }
}
