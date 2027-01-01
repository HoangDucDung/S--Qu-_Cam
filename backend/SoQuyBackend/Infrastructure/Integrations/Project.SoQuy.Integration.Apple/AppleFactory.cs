using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Integrations.Apple;
using Project.SoQuy.Integration.Apple.Services;

namespace Project.SoQuy.Integration.Apple
{
    public static class AppleFactory
    {
        internal const string RevocationClientName = "AppleRevocation";

        /// <summary>
        /// Đăng nhập Apple — kiểm identity token (cần <c>GetAppleConfig</c>)
        /// </summary>
        public static IServiceCollection AddAppleFactory(this IServiceCollection services)
        {
            services.AddHttpClient(RevocationClientName)
                .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
            services.AddIdentityTokenValidator();
            services.AddScoped<IAppleService, AppleService>();
            return services;
        }
    }
}
