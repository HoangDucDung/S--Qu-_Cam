using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Project.SoQuy.Cache.Options;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Host.Base.Configs;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Exceptions;
using Project.SoQuy.Libs.Helpers;

namespace Project.SoQuy.Host.Base.Base.Configs
{
    public static class AppGetSectionConfigure
    {
        public static void GetSectionConfigure<TOptions>(this IServiceCollection services, IConfiguration configuration, string sectionName) where TOptions : class
        {
            var section = configuration.GetSection(sectionName);

            if (!section.Exists())
                throw new BusinessException(ErrorCode.ConfigSectionNotFound, $"Section {sectionName} không tồn tại trong cấu hình.");

            services.Configure<TOptions>(section);
        }

        public static void GetAuthConfig(this IServiceCollection services, IConfiguration configuration)
        {
            GetSectionConfigure<AuthConfig>(services, configuration, ConfigKeyConstant.AuthConfig);
            services.AddSingleton<IAuthConfig>(sp => sp.GetRequiredService<IOptions<AuthConfig>>().Value);
        }

        public static void GetEmailConfig(this IServiceCollection services, IConfiguration configuration)
        {
            GetSectionConfigure<EmailConfig>(services, configuration, ConfigKeyConstant.EmailConfig);
            services.AddSingleton<IEmailConfig>(sp => sp.GetRequiredService<IOptions<EmailConfig>>().Value);
        }

        public static void GetConnectionConfig(this IServiceCollection services, IConfiguration configuration)
        {
            GetSectionConfigure<ConnectionString>(services, configuration, ConfigKeyConstant.ConnectionString);
            services.AddSingleton<IConnectionString>(sp => sp.GetRequiredService<IOptions<ConnectionString>>().Value);
        }

        public static void GetElasticConfig(this IServiceCollection services, IConfiguration configuration)
        {
            GetSectionConfigure<ElasticConfig>(services, configuration, ConfigKeyConstant.ElasticConfig);
        }

        /// <summary>
        /// Đăng ký cấu hình lưu trữ tệp. <c>RootPath</c> tương đối được quy đổi thành đường dẫn tuyệt đối
        /// theo <paramref name="contentRootPath"/> để nơi ghi tệp và nơi phục vụ tệp tĩnh luôn trùng nhau.
        /// </summary>
        public static void GetStorageConfig(this IServiceCollection services, IConfiguration configuration, string contentRootPath)
        {
            GetSectionConfigure<StorageConfig>(services, configuration, ConfigKeyConstant.StorageConfig);
            services.PostConfigure<StorageConfig>(config =>
            {
                config.RootPath = Path.GetFullPath(config.RootPath, contentRootPath);
            });
            services.AddSingleton<IStorageConfig>(sp => sp.GetRequiredService<IOptions<StorageConfig>>().Value);
        }

        /// <summary>
        /// Đăng ký cấu hình xóa tài khoản. Khóa mã hóa thiếu, sai base64 hoặc không đủ 32 byte → ném lỗi ngay, API không khởi động: phát hiện
        /// sau 14 ngày thì đã không cứu được yêu cầu nào.
        /// </summary>
        public static void GetAccountDeletionConfig(this IServiceCollection services, IConfiguration configuration)
        {
            GetSectionConfigure<AccountDeletionConfig>(services, configuration, ConfigKeyConstant.AccountDeletionConfig);

            var key = configuration.GetSection(ConfigKeyConstant.AccountDeletionConfig)[nameof(AccountDeletionConfig.EncryptionKey)] ?? string.Empty;
            var bytes = new byte[key.Length];
            if (!Convert.TryFromBase64String(key, bytes, out var length) || length != AesGcmText.KeySizeInBytes)
                throw new InvalidOperationException(
                    $"{ConfigKeyConstant.AccountDeletionConfig}:{nameof(AccountDeletionConfig.EncryptionKey)} phải là {AesGcmText.KeySizeInBytes} byte dạng base64.");

            services.AddSingleton<IAccountDeletionConfig>(sp => sp.GetRequiredService<IOptions<AccountDeletionConfig>>().Value);
        }

        #region Integration
        
        public static void GetGoogleConfig(this IServiceCollection services, IConfiguration configuration)
        {
            GetSectionConfigure<GoogleConfig>(services, configuration, ConfigKeyConstant.GoogleConfig);
            services.AddSingleton<IGoogleConfig>(sp => sp.GetRequiredService<IOptions<GoogleConfig>>().Value);
        }

        /// <summary>
        /// Đăng ký cấu hình đăng nhập Apple.
        /// </summary>
        public static void GetAppleConfig(this IServiceCollection services, IConfiguration configuration)
        {
            GetSectionConfigure<AppleConfig>(services, configuration, ConfigKeyConstant.AppleConfig);
            services.AddSingleton<IAppleConfig>(sp => sp.GetRequiredService<IOptions<AppleConfig>>().Value);
        }

        public static void GetRedisOptions(this IServiceCollection services, IConfiguration configuration)
        {
            GetSectionConfigure<CacheOption>(services, configuration, ConfigKeyConstant.CacheOptions);
        }

        #endregion
    }
}
