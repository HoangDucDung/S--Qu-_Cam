namespace Project.SoQuy.Host.Base.Base.Configs
{
    public class ConfigKeyConstant
    {
        /// <summary>
        /// Cấu hình authen
        /// </summary>
        public const string AuthConfig = "AuthConfig";

        /// <summary>
        /// Cấu hình email
        /// </summary>
        public const string EmailConfig = "EmailConfig";


        /// <summary>
        /// Cấu hình connection string
        /// </summary>
        public const string ConnectionString = "ConnectionString";

        /// <summary>
        /// Cấu hình elastic
        /// </summary>
        public const string ElasticConfig = "ElasticConfig";

        /// <summary>
        /// Cấu hình lưu trữ tệp
        /// </summary>
        public const string StorageConfig = "StorageConfig";

        /// <summary>
        /// Cấu hình xóa tài khoản
        /// </summary>
        public const string AccountDeletionConfig = "AccountDeletionConfig";

        #region Integration

        public const string GoogleConfig = "GoogleConfig";

        /// <summary>
        /// Cấu hình đăng nhập Apple — kiểm identity token
        /// </summary>
        public const string AppleConfig = "AppleConfig";

        public const string CacheOptions = "CacheOptions";

        #endregion
}
}
