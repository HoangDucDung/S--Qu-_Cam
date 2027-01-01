namespace Project.SoQuy.Domain.Share.Constants.AccountDeletions
{
    /// <summary>
    /// Thời hạn và giới hạn của việc xóa tài khoản, dùng chung cho attribute DTO, độ dài cột và app
    /// </summary>
    public static class AccountDeletionConstants
    {
        /// <summary>Số ngày chờ từ lúc gửi yêu cầu tới lúc xóa hẳn</summary>
        public const int GracePeriodDays = 14;

        /// <summary>Hạn hoàn tất mọi việc, tính từ lúc gửi yêu cầu. Tới hạn thì thôi thử lại</summary>
        public const int MaxCompletionDays = 20;

        /// <summary>Số phút dùng được của một lần xác nhận danh tính</summary>
        public const int VerificationMinutes = 30;

        /// <summary>Mã ủy quyền của Google / Apple</summary>
        public const int AuthorizationCodeMaxLength = 4096;

        /// <summary><c>verificationToken</c> gửi lên khi xác nhận cuối</summary>
        public const int VerificationTokenMaxLength = 128;

        /// <summary>Số quyết định tối đa cho mỗi danh sách quỹ</summary>
        public const int MaxFundDecisions = 500;

        /// <summary>Cột <c>AccountDeletionVerifications.ClientId</c></summary>
        public const int ClientIdMaxLength = 200;

        /// <summary>Cột <c>AccountDeletionVerifications.TokenHash</c>: SHA-256 dạng hex</summary>
        public const int TokenHashLength = 64;
    }
}
