using System;
using System.Threading;
using System.Threading.Tasks;
using AutoMapper;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Services.Auths;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;
using Xunit;

namespace Project.SoQuy.Application.Tests.Services.Auths
{
    /// <summary>Xác thực email sau đăng ký rồi đăng nhập luôn — POST /auth/verify-email</summary>
    public class AuthServiceVerifyEmailTests
    {
        private readonly Mock<IUserSoQuyManager> _users = new();
        private readonly Mock<IAuthManager> _auth = new();
        private readonly Mock<IRefreshTokenManager> _refreshTokens = new();
        private readonly Mock<IUnitOfWork> _unitOfWork = new();
        private readonly AuthService _service;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), Email = "an@example.com" };
        private readonly VerifyEmailDto _dto = new() { Email = "an@example.com", Token = "123456" };

        public AuthServiceVerifyEmailTests()
        {
            var provider = new Mock<ILazyloadProvider>();
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            provider.Setup(x => x.LazyGetRequiredService<IUserSoQuyManager>()).Returns(_users.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAuthManager>()).Returns(_auth.Object);
            provider.Setup(x => x.LazyGetRequiredService<IRefreshTokenManager>()).Returns(_refreshTokens.Object);
            provider.Setup(x => x.LazyGetRequiredService<IUnitOfWork>()).Returns(_unitOfWork.Object);
            provider.Setup(x => x.LazyGetRequiredService<IMapper>()).Returns(TestMapper.Instance);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            provider.Setup(x => x.LazyGetRequiredService<IHttpContextAccessor>()).Returns(Mock.Of<IHttpContextAccessor>());

            _users.Setup(x => x.FindByEmailAsync(_dto.Email)).ReturnsAsync(_user);
            _auth.Setup(x => x.GenerateJwtToken(_user)).ReturnsAsync(new InfoToken { AccessToken = "access", RefreshToken = "refresh" });
            _service = new AuthService(provider.Object);
        }

        [Fact]
        public async Task MaDung_KichHoatVaCapTokenDangNhapLuon()
        {
            var result = await _service.VerifyEmailAsync(_dto);

            _auth.Verify(x => x.ActiveAccountByEmailAsync(_user, "Email", "123456"), Times.Once);
            Assert.Equal("access", result.AccessToken);
            Assert.Equal("refresh", result.RefreshToken);
            _refreshTokens.Verify(x => x.CreateAsync(_user.Id, "refresh", "access", null, It.IsAny<CancellationToken>()), Times.Once);
            _unitOfWork.Verify(x => x.CommitAsync(It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task TaiKhoanBat2FA_ChiXacThuc_KhongCapToken()
        {
            _user.TwoFactorEnabled = true;

            var result = await _service.VerifyEmailAsync(_dto);

            _auth.Verify(x => x.ActiveAccountByEmailAsync(_user, "Email", "123456"), Times.Once);
            Assert.True(string.IsNullOrEmpty(result.AccessToken));
            _auth.Verify(x => x.GenerateJwtToken(It.IsAny<UserEntity>()), Times.Never);
        }

        [Fact]
        public async Task MaSai_NemLoi_KhongCapToken()
        {
            _auth.Setup(x => x.ActiveAccountByEmailAsync(_user, "Email", "123456"))
                .ThrowsAsync(new AuthException(ErrorCode.InvalidToken, "sai mã"));

            await Assert.ThrowsAsync<AuthException>(() => _service.VerifyEmailAsync(_dto));
            _auth.Verify(x => x.GenerateJwtToken(It.IsAny<UserEntity>()), Times.Never);
        }

        [Fact]
        public async Task KhongCoTaiKhoan_Nem1003()
        {
            _users.Setup(x => x.FindByEmailAsync(_dto.Email)).ReturnsAsync((UserEntity?)null);

            var ex = await Assert.ThrowsAsync<AuthException>(() => _service.VerifyEmailAsync(_dto));
            Assert.Equal(ErrorCode.AccountNotFound, ex.ErrorCode);
        }
    }
}
