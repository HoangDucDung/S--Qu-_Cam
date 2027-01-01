namespace Project.SoQuy.Domain.Integrations.Email
{
    /// <summary>
    /// Gửi email từ hộp thư chính của dự án
    /// </summary>
    public interface IEmailService
    {
        /// <summary>
        /// Gửi một email (HTML + chữ thuần) tới <see cref="EmailMessage.To"/>. Không ghi nội dung / mã vào log.
        /// </summary>
        /// <param name="message">Email đã dựng sẵn</param>
        /// <param name="cancellationToken">Token huỷ của request — bị huỷ thì <see cref="OperationCanceledException"/> ném lại nguyên vẹn</param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.EmailSendException">
        /// Không gửi được: SMTP lỗi, hết thời gian chờ, địa chỉ sai, chưa cấu hình hộp thư (môi trường không phải Development).
        /// Người gọi tự quyết định đổi thành lỗi 1021 hay bỏ qua.
        /// </exception>
        Task SendEmailAsync(EmailMessage message, CancellationToken cancellationToken = default);
    }
}
