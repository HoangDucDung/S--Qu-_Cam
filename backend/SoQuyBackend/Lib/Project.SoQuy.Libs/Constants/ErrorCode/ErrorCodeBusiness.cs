namespace Project.SoQuy.Libs.Constants.ErrorCode
{
    /// <summary>
    /// Mã lỗi nghiệp vụ (3000)
    /// </summary>
    public partial class ErrorCode
    {
        public const int NotFoundExtenal = 3000;

        // Ảnh tải lên
        public const int ImageInvalidFormat = 3006;
        public const int ImageTooLarge = 3007;
        public const int ImageEmpty = 3011;

        // Văn bản pháp lý công khai
        public const int LegalDocumentNotFound = 3130;
        // Đồng ý sai phiên bản hiện hành — HTTP 409
        public const int LegalVersionOutdated = 3131;

        // Quỹ
        // Sai mã, đã xóa hoặc không phải thành viên (không phân biệt) — HTTP 404
        public const int FundNotFound = 3132;
        // Thành viên nhưng không phải chủ quỹ — HTTP 403
        public const int FundOwnerRequired = 3133;
        // Đổi loại / tên loại khi đã từng có giao dịch — HTTP 409
        public const int FundTypeLocked = 3134;
        // Xóa quỹ đã từng có giao dịch — HTTP 409
        public const int FundHasTransactions = 3135;
        // Xóa quỹ còn người khác đang có tài khoản — HTTP 409
        public const int FundHasOtherMembers = 3136;
        // requestId đã dùng cho quỹ không còn hoặc không phải của người gọi — HTTP 409
        public const int FundCreateConflict = 3137;
        // Xóa tài khoản khi còn là chủ quỹ có người khác có tài khoản — HTTP 409
        public const int FundOwnershipTransferRequired = 3138;

        // Xóa tài khoản
        // Không xác nhận được danh tính với Google / Apple (không nói lý do)
        public const int IdentityVerificationFailed = 3139;
        // verificationToken sai, hết hạn, khác tài khoản hoặc khác nơi cấp
        public const int DeletionVerificationExpired = 3140;
        // Quỹ hoặc người được chọn đã thay đổi so với lúc xem — HTTP 409
        public const int FundDecisionsOutdated = 3141;
    }
}
