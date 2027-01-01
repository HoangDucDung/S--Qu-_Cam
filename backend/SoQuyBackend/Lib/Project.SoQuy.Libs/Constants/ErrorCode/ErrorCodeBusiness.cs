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
    }
}
