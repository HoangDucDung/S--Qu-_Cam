namespace Project.SoQuy.Libs.Constants.ErrorMessage
{
    /// <summary>
    /// Thông điệp lỗi liên quan đến các nghiệp vụ hệ thống (Business)
    /// </summary>
    public partial class ErrorMessage
    {
        public const string NotFoundExtenal = "Không tìm thấy từ dich vụ ngoài";

        // Ảnh tải lên ({0}: tên tệp, {1}: giới hạn)
        public const string ImageInvalidFormat = "Tệp '{0}' không đúng định dạng. Chỉ chấp nhận JPEG, PNG hoặc WebP.";
        public const string ImageTooLarge = "Tệp '{0}' vượt quá dung lượng cho phép ({1} MB).";
        public const string ImageEmpty = "Chưa có tệp ảnh nào được gửi lên.";

        // Văn bản pháp lý công khai
        public const string LegalDocumentNotFound = "Không tìm thấy văn bản.";
        public const string LegalVersionOutdated = "Điều khoản đã được cập nhật, vui lòng xem và đồng ý bản mới.";
    }
}
