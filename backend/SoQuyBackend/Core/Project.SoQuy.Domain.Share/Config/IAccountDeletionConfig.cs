namespace Project.SoQuy.Domain.Share.Config
{
    /// <summary>
    /// Cấu hình xóa tài khoản
    /// </summary>
    public interface IAccountDeletionConfig
    {
        /// <summary>
        /// Khóa AES-256 (32 byte, base64) mã hóa token ngắt quyền và email giữ tạm trong lúc chờ xóa. Mất hoặc đổi khóa thì không ngắt được
        /// quyền và không gửi được email của các yêu cầu đang dở.
        /// </summary>
        public string EncryptionKey { get; set; }
    }
}
