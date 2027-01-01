namespace Project.SoQuy.Domain.Share.Constants.Base
{
    /// <summary>
    /// Văn bản pháp lý công khai: key, ngôn ngữ hỗ trợ — cùng key với màn <c>/legal/[doc]</c> của app
    /// </summary>
    public static class LegalConstants
    {
        /// <summary>Điều khoản dịch vụ</summary>
        public const string TermsKey = "terms";

        /// <summary>Chính sách quyền riêng tư</summary>
        public const string PrivacyKey = "privacy";

        /// <summary>Danh sách key được phục vụ (chữ thường)</summary>
        public static readonly IReadOnlyList<string> Keys = [TermsKey, PrivacyKey];

        /// <summary>Ngôn ngữ mặc định khi không truyền / truyền ngôn ngữ không hỗ trợ</summary>
        public const string DefaultLanguage = "vi";

        /// <summary>Ngôn ngữ có bản dịch (chữ thường)</summary>
        public static readonly IReadOnlyList<string> Languages = [DefaultLanguage, "en"];

        /// <summary>
        /// Phiên bản văn bản pháp lý hiện hành — dùng chung cho Điều khoản dịch vụ + Chính sách. Đổi khi sửa nội dung
        /// đáng kể, CÙNG LÚC với ngày hiệu lực trong 4 tệp <c>Legal/Documents/*.html</c> và <c>LEGAL_VERSION</c> của app
        /// (<c>mobile/constants/legalDocuments.ts</c>) → mọi người dùng được hỏi đồng ý lại.
        /// </summary>
        public const string CurrentVersion = "2027-01-01";

        /// <summary>Độ dài tối đa của mã phiên bản (cột <c>AspNetUsers.LegalAcceptedVersion</c>, tham số đồng ý)</summary>
        public const int VersionMaxLength = 20;

        /// <summary>Độ dài tối đa tham số <c>key</c> trên route</summary>
        public const int KeyMaxLength = 20;

        /// <summary>Độ dài tối đa tham số <c>lang</c> trên query</summary>
        public const int LanguageMaxLength = 10;

        /// <summary>Thư mục (dạng tên tài nguyên nhúng) chứa tệp <c>&lt;key&gt;.&lt;lang&gt;.html</c> trong project Application</summary>
        public const string ResourceFolder = "Legal.Documents";
    }
}
