using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Project.SoQuy.Domain.Integrations.Email;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Integration.Email;
using Project.SoQuy.Integration.Email.Services;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Integrations
{
    /// <summary>
    /// Đăng ký SMTP và kiểm tra lỗi khi chưa cấu hình hộp thư.
    /// </summary>
    public class EmailFactoryTests
    {
        private static readonly EmailMessage Message =
            new("an@example.com", "Tiêu đề", "<p>123456</p>", "123456", "VerifyEmail");

        private static IEmailService Resolve(bool configured)
        {
            var config = new Mock<IEmailConfig>();
            config.SetupGet(x => x.IsConfigured).Returns(configured);
            config.SetupGet(x => x.SmtpHost).Returns("smtp.gmail.com");
            config.SetupGet(x => x.SmtpPort).Returns(587);
            config.SetupGet(x => x.SmtpUser).Returns(configured ? "soquy@example.com" : string.Empty);
            config.SetupGet(x => x.SmtpPass).Returns(configured ? "app-pass" : string.Empty);
            config.SetupGet(x => x.FromName).Returns("Sổ Quỹ");
            config.SetupGet(x => x.FromEmail).Returns(string.Empty);
            config.SetupGet(x => x.TimeoutSeconds).Returns(10);

            var services = new ServiceCollection();
            services.AddSingleton(config.Object);
            services.AddSingleton<ILoggerFactory>(NullLoggerFactory.Instance);
            services.AddScoped<ILazyloadProvider, LazyloadProvider>();
            services.AddEmailFactory();

            return services.BuildServiceProvider().CreateScope().ServiceProvider.GetRequiredService<IEmailService>();
        }

        [Fact]
        public void DuCauHinh_DungSmtp()
        {
            Assert.IsType<SmtpEmailService>(Resolve(configured: true));
        }

        [Fact]
        public async Task ThieuCauHinh_GuiLaNemLoiNgay()
        {
            var service = Resolve(configured: false);
            Assert.IsType<SmtpEmailService>(service);

            await Assert.ThrowsAsync<EmailSendException>(() => service.SendEmailAsync(Message));
        }

    }
}
