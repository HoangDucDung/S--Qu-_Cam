using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Integrations.Google;
using Project.SoQuy.Integration.Google.Services;

namespace Project.SoQuy.Integration.Google
{
    public static class GoogleFactory
    {
        internal const string TokenClientName = "GoogleToken";

        /// <summary>
        /// Đăng nhập Google: kiểm ID token, đổi mã và ngắt quyền (cần <c>GetGoogleConfig</c>)
        /// </summary>
        public static IServiceCollection AddGoogleFactory(this IServiceCollection services)
        {
            services.AddHttpClient(TokenClientName)
                .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
            services.AddIdentityTokenValidator();
            services.AddScoped<IGoogleService, GoogleService>();
            return services;
        }
    }
}
