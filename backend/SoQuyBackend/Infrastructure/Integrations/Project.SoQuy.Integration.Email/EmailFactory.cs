using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Integrations.Email;
using Project.SoQuy.Integration.Email.Services;

namespace Project.SoQuy.Integration.Email
{
    public static class EmailFactory
    {
        /// <summary>
        /// Đăng ký dịch vụ SMTP. Thiếu cấu hình hộp thư thì thao tác gửi báo lỗi.
        /// </summary>
        public static IServiceCollection AddEmailFactory(this IServiceCollection services)
        {
            services.AddScoped<IEmailService, SmtpEmailService>();
            return services;
        }
    }
}
