namespace Project.SoQuy.Domain.Integrations.Email
{
    /// <summary>
    /// Một email cần gửi
    /// </summary>
    /// <param name="To">Địa chỉ người nhận (email tài khoản)</param>
    /// <param name="Subject">Tiêu đề tiếng Việt</param>
    /// <param name="HtmlBody">Nội dung HTML — dữ liệu người dùng đã được escape</param>
    /// <param name="TextBody">Nội dung chữ thuần tương đương (ứng dụng mail không hiển thị HTML)</param>
    /// <param name="Category">Tên loại email, chỉ dùng để ghi log — KHÔNG chứa mã</param>
    public sealed record EmailMessage(string To, string Subject, string HtmlBody, string TextBody, string Category);
}
