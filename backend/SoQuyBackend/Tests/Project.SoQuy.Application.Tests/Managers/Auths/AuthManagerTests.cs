using System.IdentityModel.Tokens.Jwt;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Managers.Auths
{
    /// <summary>
    /// Cấp access token: mang phiên của máy; tài khoản bị khoá dừng với 1024 ở mọi luồng
    /// </summary>
    public class AuthManagerTests
    {
        private readonly Mock<UserManager<UserEntity>> _userManager;
        private readonly AuthManager _manager;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), FullName = "An" };

        public AuthManagerTests()
        {
            _userManager = new Mock<UserManager<UserEntity>>(
                Mock.Of<IUserStore<UserEntity>>(), null!, null!, null!, null!, null!, null!, null!, null!);
            _userManager.Setup(x => x.GetRolesAsync(_user)).ReturnsAsync(["Customer"]);
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<UserManager<UserEntity>>()).Returns(_userManager.Object);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            provider.Setup(x => x.LazyGetRequiredService<IRefreshTokenManager>()).Returns(Mock.Of<IRefreshTokenManager>());
            provider.Setup(x => x.LazyGetRequiredService<IAuthConfig>()).Returns(Mock.Of<IAuthConfig>(c =>
                c.SecretKey == new string('k', 64) && c.Issuer == "SoQuy" && c.Audience == "SoQuy" && c.ExpiresTime == 3600));
            _manager = new AuthManager(provider.Object);
        }

        [Fact]
        public async Task AccessToken_MangSid_TaiKhoanKhongEmailVanCapDuoc()
        {
            var sessionId = Guid.NewGuid();

            var info = await _manager.GenerateJwtToken(_user, sessionId);

            var token = new JwtSecurityTokenHandler().ReadJwtToken(info.AccessToken);
            Assert.Equal(sessionId.ToString(), token.Claims.Single(c => c.Type == JwtRegisteredClaimNames.Sid).Value);
            Assert.Equal(string.Empty, info.Email);
        }

        [Fact]
        public async Task TaiKhoanBiKhoa_KhongCapToken_1024()
        {
            _userManager.Setup(x => x.IsLockedOutAsync(_user)).ReturnsAsync(true);

            var ex = await Assert.ThrowsAsync<AuthException>(() => _manager.GenerateJwtToken(_user, Guid.NewGuid()));

            Assert.Equal(ErrorCode.AccountSuspended, ex.ErrorCode);
            _userManager.Verify(x => x.GetRolesAsync(It.IsAny<UserEntity>()), Times.Never);
        }
    }
}
