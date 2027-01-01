using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Integrations.Google;
using Project.SoQuy.Integration.Google.Services;

namespace Project.SoQuy.Integration.Google
{
    public static class GoogleFactory
    {
        /// <summary>
        /// Đăng ký đăng nhập Google.
        /// </summary>
        public static IServiceCollection AddGoogleFactory(this IServiceCollection services)
        {
            services.AddScoped<IGoogleService, GoogleService>();
            return services;
        }
    }
}
