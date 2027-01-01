using Project.SoQuy.Domain.Share.Config;

namespace Project.SoQuy.Application.Tests.Integrations
{
    /// <summary>
    /// Quy tắc cấu hình hộp thư dự án
    /// </summary>
    public class EmailConfigRulesTests
    {
        [Theory]
        [InlineData("smtp.gmail.com", "soquy@example.com", "app-pass", true)]
        [InlineData("smtp.gmail.com", "soquy@example.com", "", false)]
        [InlineData("smtp.gmail.com", "", "app-pass", false)]
        [InlineData("", "soquy@example.com", "app-pass", false)]
        [InlineData("smtp.gmail.com", "  ", "app-pass", false)]
        [InlineData(null, null, null, false)]
        public void IsConfigured_CanDuMayChuTaiKhoanMatKhau(string? host, string? user, string? pass, bool expected)
        {
            Assert.Equal(expected, EmailConfigRules.IsConfigured(host, user, pass));
        }

        [Theory]
        [InlineData(0, 10)]
        [InlineData(-5, 10)]
        [InlineData(3, 3)]
        [InlineData(30, 30)]
        public void EffectiveTimeoutSeconds_KhongHopLe_Ve10(int configured, int expected)
        {
            Assert.Equal(expected, EmailConfigRules.EffectiveTimeoutSeconds(configured));
        }

        [Theory]
        [InlineData("", "soquy@example.com", "soquy@example.com")]
        [InlineData(null, "soquy@example.com", "soquy@example.com")]
        [InlineData("no-reply@soquy.example", "soquy@example.com", "no-reply@soquy.example")]
        public void EffectiveFromEmail_TrongThiDungTaiKhoan(string? from, string user, string expected)
        {
            Assert.Equal(expected, EmailConfigRules.EffectiveFromEmail(from, user));
        }
    }
}
