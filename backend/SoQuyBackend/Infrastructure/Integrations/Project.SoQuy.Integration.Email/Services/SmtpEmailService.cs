using System.Net.Sockets;
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Logging;
using MimeKit;
using Project.SoQuy.Domain.Integrations.Email;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;
using Project.SoQuy.Libs.Helpers;

namespace Project.SoQuy.Integration.Email.Services
{
    /// <summary>
    /// Gửi email qua SMTP hộp thư dự án bằng MailKit. Mỗi lần gửi một kết nối mới (lượng mail nhỏ);
    /// tổng thời gian chặn bởi <see cref="IEmailConfig.TimeoutSeconds"/>. Mọi lỗi → <see cref="EmailSendException"/>,
    /// log chỉ ghi loại email + địa chỉ đã che, KHÔNG ghi nội dung / mã.
    /// </summary>
    internal sealed class SmtpEmailService(ILazyloadProvider lazyloadProvider) : ServiceIntegrationBase<SmtpEmailService>(lazyloadProvider), IEmailService
    {
        private IEmailConfig Config => _lazyloadProvider.LazyGetRequiredService<IEmailConfig>();

        public async Task SendEmailAsync(EmailMessage message, CancellationToken cancellationToken = default)
        {
            var config = Config;
            var maskedTo = EmailAddressMask.Mask(message.To);

            if (!config.IsConfigured)
            {
                Logger.LogError("Chưa cấu hình hộp thư dự án (EmailConfig:SmtpUser / SmtpPass) — không gửi được email {Category} tới {To}",
                    message.Category, maskedTo);
                throw new EmailSendException("Chưa cấu hình hộp thư dự án (EmailConfig:SmtpUser / SmtpPass).");
            }

            var timeoutSeconds = EmailConfigRules.EffectiveTimeoutSeconds(config.TimeoutSeconds);
            using var timeoutCts = new CancellationTokenSource(TimeSpan.FromSeconds(timeoutSeconds));
            using var linkedCts = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, timeoutCts.Token);
            var token = linkedCts.Token;

            try
            {
                var mime = BuildMimeMessage(config, message);

                using var client = new SmtpClient { Timeout = timeoutSeconds * 1000 };
                // 465 = SSL ngay khi kết nối; cổng khác (587 của Gmail) = BẮT BUỘC STARTTLS, không gửi mật khẩu qua kênh trần
                var socketOptions = config.SmtpPort == 465 ? SecureSocketOptions.SslOnConnect : SecureSocketOptions.StartTls;
                await client.ConnectAsync(config.SmtpHost, config.SmtpPort, socketOptions, token);
                await client.AuthenticateAsync(config.SmtpUser, config.SmtpPass, token);
                await client.SendAsync(mime, token);
                await client.DisconnectAsync(true, token);

                Logger.LogInformation("Đã gửi email {Category} tới {To}", message.Category, maskedTo);
            }
            catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
            {
                // Client huỷ request — không phải lỗi gửi mail
                throw;
            }
            catch (Exception ex) when (ex is OperationCanceledException or TimeoutException or IOException or SocketException
                or SmtpCommandException or SmtpProtocolException or AuthenticationException or ServiceNotConnectedException
                or ParseException or InvalidOperationException)
            {
                Logger.LogError(ex, "Gửi email {Category} tới {To} thất bại", message.Category, maskedTo);
                throw new EmailSendException($"Gửi email {message.Category} thất bại: {ex.GetType().Name}", ex);
            }
        }

        private static MimeMessage BuildMimeMessage(IEmailConfig config, EmailMessage message)
        {
            var mime = new MimeMessage();
            mime.From.Add(new MailboxAddress(config.FromName, EmailConfigRules.EffectiveFromEmail(config.FromEmail, config.SmtpUser)));
            mime.To.Add(MailboxAddress.Parse(message.To));
            mime.Subject = message.Subject;
            mime.Body = new BodyBuilder { TextBody = message.TextBody, HtmlBody = message.HtmlBody }.ToMessageBody();
            return mime;
        }
    }
}
