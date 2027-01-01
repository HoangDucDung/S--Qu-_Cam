using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Host.Base.Base.Configs;
using Project.SoQuy.Libs.Exceptions;
using Project.SoQuy.Libs.Constants.ErrorCode;

namespace Project.SoQuy.Application.Tests.Integrations
{
    public class AppleConfigTests
    {
        private static ServiceProvider CreateProvider(string? key = null, string? value = null)
        {
            var configuration = new ConfigurationBuilder().AddJsonFile("Config/Apple.json").Build();
            if (key != null)
                configuration[$"AppleConfig:{key}"] = value;

            var services = new ServiceCollection();
            services.GetAppleConfig(configuration);
            return services.BuildServiceProvider();
        }

        [Fact]
        public void CauHinhMacDinh_DangNhapKhongCanKhoaRieng()
        {
            using var provider = CreateProvider();
            var config = provider.GetRequiredService<IAppleConfig>();

            Assert.Equal("https://appleid.apple.com", config.Url);
            Assert.Contains("vn.com.soquy", config.ClientIds);
            Assert.Empty(config.PrivateKey);
            Assert.Equal("https://appleid.apple.com/auth/token", config.TokenUrl);
            Assert.Equal("https://appleid.apple.com/auth/revoke", config.RevokeUrl);
        }

        [Fact]
        public void CauHinhDuocNapQuaOptions()
        {
            using var provider = CreateProvider("KeysUrl", "https://appleid.apple.com/custom/keys");
            var config = provider.GetRequiredService<IAppleConfig>();

            Assert.Equal("https://appleid.apple.com/custom/keys", config.KeysUrl);
            Assert.Equal(TimeSpan.FromHours(12), config.KeysLifetime);
        }

        [Fact]
        public void ThieuSectionAppleConfig_NemLoiCauHinh()
        {
            var configuration = new ConfigurationBuilder().Build();
            var services = new ServiceCollection();

            var exception = Assert.Throws<BusinessException>(() => services.GetAppleConfig(configuration));
            Assert.Equal(ErrorCode.ConfigSectionNotFound, exception.ErrorCode);
            Assert.Contains("AppleConfig", exception.Message);
        }
    }
}
