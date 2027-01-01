using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Libs.Helpers;
using static Project.SoQuy.Domain.Share.Constants.Auths.PasswordResetConstants;

namespace Project.SoQuy.Application.Tests.Helpers
{
    /// <summary>
    /// Mật khẩu ngẫu nhiên khi quên mật khẩu: luôn đạt quy tắc Identity, không ký tự dễ nhầm, không lặp
    /// </summary>
    public class TemporaryPasswordGeneratorTests
    {
        private static string NewPassword() => TemporaryPasswordGenerator.Generate(TemporaryPasswordLength, Uppercase, Lowercase, Digits);

        [Fact]
        public void Generate_LuonDatQuyTacIdentity_KhongKyTuDeNham()
        {
            for (var i = 0; i < 500; i++)
            {
                var password = NewPassword();

                Assert.Equal(PasswordResetConstants.TemporaryPasswordLength, password.Length);
                Assert.Contains(password, char.IsUpper);
                Assert.Contains(password, char.IsLower);
                Assert.Contains(password, char.IsDigit);
                Assert.DoesNotContain(password, c => "0Oo1lI".Contains(c));
            }
        }

        [Fact]
        public void Generate_MoiLanKhacNhau()
        {
            var passwords = Enumerable.Range(0, 200).Select(_ => NewPassword()).ToHashSet();

            Assert.Equal(200, passwords.Count);
        }

        [Fact]
        public void Generate_DoDaiToiThieu3_VanDuBaNhom()
        {
            var password = TemporaryPasswordGenerator.Generate(3, "A", "b", "7");

            Assert.Equal(3, password.Length);
            Assert.Equal("7Ab", string.Concat(password.OrderBy(c => c)));
        }

        [Theory]
        [InlineData(2, "A", "b", "7")]
        [InlineData(10, "", "b", "7")]
        [InlineData(10, "A", "", "7")]
        [InlineData(10, "A", "b", "")]
        public void Generate_ThamSoSai_NemArgumentException(int length, string upper, string lower, string digits)
        {
            Assert.ThrowsAny<ArgumentException>(() => TemporaryPasswordGenerator.Generate(length, upper, lower, digits));
        }
    }
}
