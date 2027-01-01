using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;
using static Project.SoQuy.Domain.Share.Constants.Auths.PasswordResetConstants;

namespace Project.SoQuy.Application.Tests.Managers.Auths
{
    /// <summary>
    /// Mã đặt lại mật khẩu: mục đích riêng, bộ đếm nhập sai, sai lần 5 → huỷ mã (đổi security stamp) → 1023
    /// </summary>
    public class AuthManagerPasswordResetTests
    {
        private readonly Mock<UserManager<UserEntity>> _userManager;
        private readonly AuthManager _manager;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), Email = "an@example.com" };
        private string? _attempts;

        public AuthManagerPasswordResetTests()
        {
            _userManager = new Mock<UserManager<UserEntity>>(
                Mock.Of<IUserStore<UserEntity>>(), null!, null!, null!, null!, null!, null!, null!, null!);
            _userManager.Setup(x => x.GenerateUserTokenAsync(_user, CodeProvider, CodePurpose)).ReturnsAsync("123456");
            _userManager.Setup(x => x.VerifyUserTokenAsync(_user, CodeProvider, CodePurpose, It.IsAny<string>()))
                .ReturnsAsync((UserEntity _, string _, string _, string code) => code == "123456");
            _userManager.Setup(x => x.GetAuthenticationTokenAsync(_user, AttemptsLoginProvider, AttemptsTokenName))
                .ReturnsAsync(() => _attempts);
            _userManager.Setup(x => x.SetAuthenticationTokenAsync(_user, AttemptsLoginProvider, AttemptsTokenName, It.IsAny<string?>()))
                .Callback<UserEntity, string, string, string?>((_, _, _, v) => _attempts = v)
                .ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.RemoveAuthenticationTokenAsync(_user, AttemptsLoginProvider, AttemptsTokenName))
                .Callback(() => _attempts = null)
                .ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.UpdateSecurityStampAsync(_user)).ReturnsAsync(IdentityResult.Success);

            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<UserManager<UserEntity>>()).Returns(_userManager.Object);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            _manager = new AuthManager(provider.Object);
        }

        [Fact]
        public async Task SinhMa_DungMucDichRieng_XoaBoDem()
        {
            _attempts = "3";

            var code = await _manager.GeneratePasswordResetCodeAsync(_user);

            Assert.Equal("123456", code);
            Assert.Null(_attempts);
        }

        [Fact]
        public async Task MaDung_XoaBoDem_KhongLoi()
        {
            _attempts = "2";

            await _manager.VerifyPasswordResetCodeAsync(_user, " 123456 ");

            Assert.Null(_attempts);
            _userManager.Verify(x => x.UpdateSecurityStampAsync(It.IsAny<UserEntity>()), Times.Never);
        }

        [Fact]
        public async Task MaSai_TangBoDem_1022()
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(() => _manager.VerifyPasswordResetCodeAsync(_user, "000000"));

            Assert.Equal(ErrorCode.PasswordResetCodeInvalid, ex.ErrorCode);
            Assert.Equal("1", _attempts);
        }

        [Fact]
        public async Task SaiLanThu5_HuyMa_1023_SauDoDemLai()
        {
            for (var i = 1; i < MaxFailedAttempts; i++)
            {
                var ex = await Assert.ThrowsAsync<BusinessException>(() => _manager.VerifyPasswordResetCodeAsync(_user, "000000"));
                Assert.Equal(ErrorCode.PasswordResetCodeInvalid, ex.ErrorCode);
            }

            var last = await Assert.ThrowsAsync<BusinessException>(() => _manager.VerifyPasswordResetCodeAsync(_user, "000000"));

            Assert.Equal(ErrorCode.PasswordResetTooManyAttempts, last.ErrorCode);
            Assert.Equal(System.Net.HttpStatusCode.UnprocessableContent, last.StatusCode);
            _userManager.Verify(x => x.UpdateSecurityStampAsync(_user), Times.Once);
            Assert.Null(_attempts);
        }
    }
}
