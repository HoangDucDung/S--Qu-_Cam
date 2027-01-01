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

        // Quỹ
        public const string FundNotFound = "Không tìm thấy quỹ.";
        public const string FundOwnerRequired = "Chỉ chủ quỹ mới được thực hiện việc này.";
        public const string FundTypeLocked = "Quỹ đã có giao dịch nên không đổi được loại quỹ.";
        public const string FundHasTransactions = "Quỹ đã có giao dịch nên không xóa được.";
        public const string FundHasOtherMembers = "Quỹ đã có người khác tham gia nên không xóa được.";
        public const string FundCreateConflict = "Yêu cầu tạo quỹ này đã được dùng, vui lòng thử lại.";
        public const string FundOwnershipTransferRequired = "Bạn đang là chủ quỹ có người khác tham gia nên chưa xóa được tài khoản.";

        // Xóa tài khoản
        public const string IdentityVerificationFailed = "Không xác nhận được, vui lòng thử lại đúng tài khoản đã dùng với Sổ Quỹ.";
        public const string DeletionVerificationExpired = "Lần xác nhận đã hết hạn, vui lòng xác nhận lại.";
        public const string FundDecisionsOutdated = "Danh sách quỹ đã thay đổi, vui lòng xem lại.";
    }
}
