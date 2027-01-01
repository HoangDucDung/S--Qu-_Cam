using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Host.Base.Base.Configs;

namespace Project.SoQuy.Application.Tests.Integrations
{
    public class GoogleConfigTests
    {
        [Fact]
        public void CauHinhMacDinh_CoDiaChiKhoaVaHaiIssuer()
        {
            var configuration = new ConfigurationBuilder().AddJsonFile("Config/Google.json").Build();
            var services = new ServiceCollection();
            services.GetGoogleConfig(configuration);
            using var provider = services.BuildServiceProvider();

            var config = provider.GetRequiredService<IGoogleConfig>();

            Assert.Equal("https://www.googleapis.com/oauth2/v3/certs", config.KeysUrl);
            Assert.Equal(["https://accounts.google.com", "accounts.google.com"], config.Issuers);
            Assert.Equal(TimeSpan.FromHours(12), config.KeysLifetime);
            Assert.Equal("https://oauth2.googleapis.com/token", config.TokenUrl);
            Assert.Equal("https://oauth2.googleapis.com/revoke", config.RevokeUrl);
            // File được git theo dõi: khóa bí mật phải để trống
            Assert.Empty(config.ClientSecret);
        }
    }
}
