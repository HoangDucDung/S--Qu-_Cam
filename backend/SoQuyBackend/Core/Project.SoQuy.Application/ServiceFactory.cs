using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Application.Contract.Services.Auths;
using Project.SoQuy.Application.Contract.Services.Base;
using Project.SoQuy.Application.Contract.Services.Business;
using Project.SoQuy.Application.Contract.Services.Funds;
using Project.SoQuy.Application.Services.Auths;
using Project.SoQuy.Application.Services.Base;
using Project.SoQuy.Application.Services.Business;
using Project.SoQuy.Application.Services.Funds;

namespace Project.SoQuy.Application
{
    public static class ServiceFactory
    {
        public static IServiceCollection AddAuthServiceFactory(this IServiceCollection services)
        {
            services.AddScoped<IAuthService, AuthService>();
            return services;
        }

        public static IServiceCollection AddBusinessServiceFactory(this IServiceCollection services)
        {
            services.AddScoped<IUserService, UserService>();
            services.AddScoped<IFundService, FundService>();
            // Văn bản pháp lý công khai
            services.AddScoped<ILegalDocumentService, LegalDocumentService>();
            return services;
        }
    }
}
