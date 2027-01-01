namespace Project.SoQuy.Libs.Exceptions
{
    /// <summary>
    /// Lỗi hạ tầng khi gửi email (SMTP, mạng, hết thời gian, chưa cấu hình). Không phải lỗi HTTP: thông điệp có thể chứa
    /// chi tiết kỹ thuật nên KHÔNG trả thẳng ra API — service đổi thành <c>BusinessException(1021)</c> hoặc chỉ ghi log.
    /// </summary>
    public class EmailSendException : Exception
    {
        public EmailSendException(string message, Exception? innerException = null) : base(message, innerException)
        {
        }
    }
}
