using System.Reflection;
using Microsoft.Extensions.Configuration;
using Project.SoQuy.Extension;

namespace Project.SoQuy.Host.Base.Base.Bases
{
    public static class ConfigurationBase
    {
        // Phương thức này giờ sẽ trả về IConfigurationBuilder
        public static IConfigurationBuilder AddBaseConfiguration(this IConfigurationBuilder builder, List<string> fileConfigs)
        {
            if (fileConfigs.IsNullOrEmpty()) return builder;

            var pathConfigs = Path.Combine(AppContext.BaseDirectory, "Config");

            if (!Directory.Exists(pathConfigs))
            {
                // Mặc định lùi 3 thư mục từ CurrentDirectory trong môi trường phát triển (Development)
                pathConfigs = Path.Combine(Directory.GetCurrentDirectory(), "..", "..", "Config");
            }

            builder.SetBasePath(pathConfigs);

            foreach (var file in fileConfigs)
            {
                builder.AddJsonFile(file, optional: true, reloadOnChange: true);
            }

            // Nạp SAU các file JSON để ghi đè được giá trị bí mật để trống trong Config/*.json
            // (VD EmailConfig:SmtpPass) mà không phải ghi khoá vào file đang được git theo dõi.
            //  - user-secrets: dùng khi dev (`dotnet user-secrets set ...`), optional → không có thì bỏ qua.
            //  - biến môi trường: dùng khi deploy (VD EmailConfig__SmtpPass).
            var entryAssembly = Assembly.GetEntryAssembly();
            if (entryAssembly is not null)
            {
                builder.AddUserSecrets(entryAssembly, optional: true, reloadOnChange: true);
            }
            builder.AddEnvironmentVariables();

            return builder;
        }
    }
}
