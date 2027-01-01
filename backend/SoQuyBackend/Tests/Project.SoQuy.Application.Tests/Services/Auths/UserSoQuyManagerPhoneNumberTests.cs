using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Auths
{
    /// <summary>
    /// Chuẩn hoá số di động Việt Nam trước khi lưu (để sau này lấy lại mật khẩu / đăng nhập bằng số điện thoại)
    /// </summary>
    public class UserSoQuyManagerPhoneNumberTests
    {
        [Theory]
        [InlineData("0912345678", "0912345678")]
        [InlineData("0912 345 678", "0912345678")]
        [InlineData("091.234.5678", "0912345678")]
        [InlineData("+84 912 345 678", "0912345678")]
        [InlineData("84912345678", "0912345678")]
        [InlineData("(+84) 35-123-4567", "0351234567")]
        public void Normalize_ValidNumbers(string input, string expected)
        {
            Assert.Equal(expected, UserSoQuyManager.NormalizePhoneNumber(input));
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void Normalize_Empty_ReturnsNull(string? input)
        {
            Assert.Null(UserSoQuyManager.NormalizePhoneNumber(input));
        }

        [Theory]
        [InlineData("12345")]
        [InlineData("0212345678")]
        [InlineData("09123456789")]
        [InlineData("09a2345678")]
        [InlineData("0951234567")]
        [InlineData("0311234567")]
        [InlineData("0501234567")]
        [InlineData("0801234567")]
        public void Normalize_Invalid_Throws(string input)
        {
            var ex = Assert.Throws<BusinessException>(() => UserSoQuyManager.NormalizePhoneNumber(input));
            Assert.Equal(ErrorCode.InvalidPhoneNumber, ex.ErrorCode);
        }
    }
}
