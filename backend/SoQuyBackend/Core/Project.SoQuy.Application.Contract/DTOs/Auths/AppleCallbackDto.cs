namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// Kết quả Apple gửi về <c>login/apple/callback</c> (form). Cố ý KHÔNG có attribute kiểm tra: dữ liệu sai vẫn phải chuyển
    /// người dùng về app, không được trả 400 trong trình duyệt. Service tự giới hạn độ dài.
    /// </summary>
    public class AppleCallbackDto
    {
        /// <summary>Chuỗi app tạo khi mở trang Apple, trả lại nguyên vẹn để app so</summary>
        public string? State { get; set; }

        /// <summary>Identity token (JWT)</summary>
        public string? IdToken { get; set; }

        /// <summary>JSON chứa tên — Apple chỉ gửi ở lần đầu người dùng cho phép</summary>
        public string? User { get; set; }

        /// <summary>Mã lỗi của Apple, VD <c>user_cancelled_authorize</c></summary>
        public string? Error { get; set; }
    }
}
