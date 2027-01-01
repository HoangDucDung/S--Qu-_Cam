using Microsoft.Extensions.Logging;
using Project.SoQuy.Domain.Integrations.Email;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Integration.Email.Services
{
    /// <summary>
    /// CHỈ dùng ở Development khi chưa cấu hình hộp thư dự án: không gửi, in email (kèm mã) ra log
    /// <c>[DEV EMAIL]</c> để người phát triển vẫn thử được luồng đăng ký / 2 lớp. <see cref="EmailFactory"/> không bao giờ
    /// đăng ký bản này ở môi trường khác.
    /// </summary>
    internal sealed class DevLogEmailService(ILazyloadProvider lazyloadProvider) : ServiceIntegrationBase<DevLogEmailService>(lazyloadProvider), IEmailService
    {
        public Task SendEmailAsync(EmailMessage message, CancellationToken cancellationToken = default)
        {
            Logger.LogInformation("[DEV EMAIL] {To} | {Subject}\n{Body}", message.To, message.Subject, message.TextBody);
            return Task.CompletedTask;
        }
    }
}
