using AutoMapper;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Services.Auths;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Integrations.Apple;
using Project.SoQuy.Domain.Integrations.Email;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Models.Integrations.Apple;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Auths
{
    /// <summary>
    /// Đăng nhập Apple — cùng ý tưởng Google: token hợp lệ → tìm theo email, chưa có thì tạo mới
    /// </summary>
    public class AuthServiceAppleTests
    {
        private const string Email = "an@privaterelay.appleid.com";

        private readonly Mock<IAppleService> _apple = new();
        private readonly Mock<IUserSoQuyManager> _users = new();
        private readonly AuthService _service;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), Email = Email, FullName = "An", EmailConfirmed = true };

        public AuthServiceAppleTests()
        {
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            _apple.Setup(x => x.ValidateIdentityTokenAsync("token", "nonce", It.IsAny<CancellationToken>()))
                .ReturnsAsync(new AppleUserInfo { Sub = "apple-sub-1", Email = Email, EmailVerified = true, IsPrivateEmail = true });
            var auth = new Mock<IAuthManager>();
            auth.Setup(x => x.GenerateJwtToken(_user)).ReturnsAsync(new InfoToken { AccessToken = "a", RefreshToken = "r" });

            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<IAppleService>()).Returns(_apple.Object);
            provider.Setup(x => x.LazyGetRequiredService<IUserSoQuyManager>()).Returns(_users.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAuthManager>()).Returns(auth.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAuthRepository>()).Returns(Mock.Of<IAuthRepository>());
            provider.Setup(x => x.LazyGetRequiredService<IEmailService>()).Returns(Mock.Of<IEmailService>());
            provider.Setup(x => x.LazyGetRequiredService<IRefreshTokenManager>()).Returns(Mock.Of<IRefreshTokenManager>());
            provider.Setup(x => x.LazyGetRequiredService<IUnitOfWork>()).Returns(Mock.Of<IUnitOfWork>());
            provider.Setup(x => x.LazyGetRequiredService<IMapper>()).Returns(TestMapper.Instance);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            provider.Setup(x => x.LazyGetRequiredService<IHttpContextAccessor>()).Returns(Mock.Of<IHttpContextAccessor>());

            _users.Setup(x => x.FindByEmailAsync(Email)).ReturnsAsync(_user);
            _service = new AuthService(provider.Object);
        }

        [Fact]
        public async Task TaiKhoanMoi_TaoVoiProviderApple_TenVaPhienBanDieuKhoan()
        {
            _users.Setup(x => x.FindByEmailAsync(Email)).ReturnsAsync((UserEntity?)null);
            _users.Setup(x => x.CreateDataUser(It.IsAny<RegisterUser>(), It.IsAny<CancellationToken>())).ReturnsAsync(_user);

            var result = await _service.LoginAppleAsync(new LoginAppleDto
            {
                IdentityToken = "token", Nonce = "nonce", FullName = "  Nguyễn An ", AcceptedLegalVersion = "2026-12-15",
            });

            Assert.Equal("a", result.AccessToken);
            _users.Verify(x => x.CreateDataUser(It.Is<RegisterUser>(r =>
                r.Email == Email
                && r.Provider == ProviderLogin.Apple
                && r.ProviderKey == "apple-sub-1"
                && r.FullName == "Nguyễn An"
                && r.AvatarUrl == string.Empty
                && r.AcceptedLegalVersion == "2026-12-15"), It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task TaiKhoanCoSan_KhongTaoMoi()
        {
            var result = await _service.LoginAppleAsync(new LoginAppleDto { IdentityToken = "token", Nonce = "nonce", FullName = "Tên khác" });

            Assert.Equal("a", result.AccessToken);
            _users.Verify(x => x.CreateDataUser(It.IsAny<RegisterUser>(), It.IsAny<CancellationToken>()), Times.Never);
            Assert.Equal("An", _user.FullName);
        }

        [Fact]
        public async Task TokenSai_Loi1002()
        {
            var ex = await Assert.ThrowsAsync<AuthException>(() =>
                _service.LoginAppleAsync(new LoginAppleDto { IdentityToken = "sai", Nonce = "nonce" }));

            Assert.Equal(ErrorCode.InvalidToken, ex.ErrorCode);
        }

        [Fact]
        public async Task TokenKhongCoEmail_Loi1002()
        {
            _apple.Setup(x => x.ValidateIdentityTokenAsync("token", "nonce", It.IsAny<CancellationToken>()))
                .ReturnsAsync(new AppleUserInfo { Sub = "apple-sub-1" });

            var ex = await Assert.ThrowsAsync<AuthException>(() =>
                _service.LoginAppleAsync(new LoginAppleDto { IdentityToken = "token", Nonce = "nonce" }));

            Assert.Equal(ErrorCode.InvalidToken, ex.ErrorCode);
        }

        [Fact]
        public async Task TokenRong_Loi1002()
        {
            var ex = await Assert.ThrowsAsync<AuthException>(() =>
                _service.LoginAppleAsync(new LoginAppleDto { IdentityToken = "" }));

            Assert.Equal(ErrorCode.InvalidToken, ex.ErrorCode);
        }
    }
}
