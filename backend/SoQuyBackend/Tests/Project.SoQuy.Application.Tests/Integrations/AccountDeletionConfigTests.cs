using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Host.Base.Base.Configs;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Integrations
{
    /// <summary>
    /// Khóa mã hóa sai thì API phải dừng ngay lúc khởi động
    /// </summary>
    public class AccountDeletionConfigTests
    {
        private static IAccountDeletionConfig Load(string? key)
        {
            var configuration = new ConfigurationBuilder().AddJsonFile("Config/AccountDeletion.json").Build();
            if (key is not null) configuration["AccountDeletionConfig:EncryptionKey"] = key;

            var services = new ServiceCollection();
            services.GetAccountDeletionConfig(configuration);
            return services.BuildServiceProvider().GetRequiredService<IAccountDeletionConfig>();
        }

        [Fact]
        public void KhoaCuaMayPhatTrien_Du32Byte()
        {
            Assert.Equal(32, Convert.FromBase64String(Load(null).EncryptionKey).Length);
        }

        [Theory]
        [InlineData("")]
        [InlineData("khong phai base64!")]
        [InlineData("AAAAAAAAAAAAAAAAAAAAAA==")] // 16 byte
        [InlineData("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")] // 39 byte
        public void KhoaThieuHoacSai_KhongKhoiDong(string key)
        {
            var ex = Assert.Throws<InvalidOperationException>(() => Load(key));

            Assert.Contains("AccountDeletionConfig:EncryptionKey", ex.Message);
            if (key.Length > 0) Assert.DoesNotContain(key, ex.Message);
        }

        [Fact]
        public void ThieuFileCauHinh_KhongKhoiDong()
        {
            Assert.Throws<BusinessException>(() => new ServiceCollection().GetAccountDeletionConfig(new ConfigurationBuilder().Build()));
        }
    }
}
