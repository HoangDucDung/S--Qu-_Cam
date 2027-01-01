using System.Net;
using AutoMapper;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Services.Auths;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Integrations.Email;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Auths
{
    /// <summary>
    /// Gửi mã xác thực qua email thay cho log: đúng người nhận / loại email, đăng ký không bị chặn khi gửi
    /// lỗi, các luồng còn lại trả 422 / 1021 (không bao giờ 401), không ghi mã vào log
    /// </summary>
    public class AuthServiceEmailTests
    {
        private const string Code = "123456";

        private readonly Mock<IUserSoQuyManager> _users = new();
        private readonly Mock<IAuthManager> _auth = new();
        private readonly Mock<IEmailService> _email = new();
        private readonly Mock<ILogger> _logger = new();
        private readonly AuthService _service;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), Email = "an@example.com", FullName = "An", EmailConfirmed = true };
        private readonly List<EmailMessage> _sent = [];

        public AuthServiceEmailTests()
        {
            var provider = new Mock<ILazyloadProvider>();
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(_logger.Object);
            _logger.Setup(x => x.IsEnabled(It.IsAny<LogLevel>())).Returns(true);
            provider.Setup(x => x.LazyGetRequiredService<IUserSoQuyManager>()).Returns(_users.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAuthManager>()).Returns(_auth.Object);
            provider.Setup(x => x.LazyGetRequiredService<IEmailService>()).Returns(_email.Object);
            provider.Setup(x => x.LazyGetRequiredService<IRefreshTokenManager>()).Returns(Mock.Of<IRefreshTokenManager>());
            provider.Setup(x => x.LazyGetRequiredService<IUnitOfWork>()).Returns(Mock.Of<IUnitOfWork>());
            provider.Setup(x => x.LazyGetRequiredService<IMapper>()).Returns(TestMapper.Instance);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            provider.Setup(x => x.LazyGetRequiredService<IHttpContextAccessor>()).Returns(Mock.Of<IHttpContextAccessor>());

            _users.Setup(x => x.FindByIdAsync(_user.Id)).ReturnsAsync(_user);
            _users.Setup(x => x.FindByEmailAsync(_user.Email!)).ReturnsAsync(_user);
            _users.Setup(x => x.FindByEmailOrUserNameAsync(_user.Email!)).ReturnsAsync(_user);
            _users.Setup(x => x.CreateDataUser(It.IsAny<RegisterUser>(), It.IsAny<CancellationToken>())).ReturnsAsync(_user);
            _auth.Setup(x => x.GenerateTwoFactorTokenAsync(_user, "Email")).ReturnsAsync(Code);
            _email.Setup(x => x.SendEmailAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()))
                .Callback<EmailMessage, CancellationToken>((m, _) => _sent.Add(m))
                .Returns(Task.CompletedTask);

            _service = new AuthService(provider.Object);
        }

        private void EmailFails() =>
            _email.Setup(x => x.SendEmailAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(new EmailSendException("smtp lỗi"));

        private void AssertSentOnce(string category)
        {
            var message = Assert.Single(_sent);
            Assert.Equal(_user.Email, message.To);
            Assert.Equal(category, message.Category);
            Assert.Contains(Code, message.TextBody);
            Assert.Contains(Code, message.HtmlBody);
        }

        private void AssertCodeNeverLogged()
        {
            foreach (var invocation in _logger.Invocations)
                foreach (var arg in invocation.Arguments)
                    Assert.DoesNotContain(Code, arg?.ToString() ?? string.Empty);
        }

        private static void Assert1021(BusinessException ex)
        {
            Assert.Equal(ErrorCode.EmailSendFailed, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.UnprocessableContent, ex.StatusCode);
        }

        // ---- US1: đăng ký ----

        [Fact]
        public async Task DangKy_GuiEmailXacThucDungNguoiNhan()
        {
            var result = await _service.RegisterAsync(new RegisterDto { Email = _user.Email!, Password = "Abc123", UserName = "an" });

            Assert.Equal(_user.Email, result.Email);
            AssertSentOnce("VerifyEmail");
            AssertCodeNeverLogged();
        }

        [Fact]
        public async Task DangKy_GuiLoi_VanThanhCong_KhongLoMa()
        {
            EmailFails();

            var result = await _service.RegisterAsync(new RegisterDto { Email = _user.Email!, Password = "Abc123", UserName = "an" });

            Assert.Equal(_user.Email, result.Email);
            AssertCodeNeverLogged();
        }

        [Theory]
        [InlineData("2026-12-15")]
        [InlineData(null)]
        public async Task DangKy_TruyenPhienBanDieuKhoanXuongManager(string? version)
        {
            await _service.RegisterAsync(new RegisterDto { Email = _user.Email!, Password = "Abc123", AcceptedLegalVersion = version });

            // manager quyết định lưu hay không (chỉ khi đúng phiên bản hiện hành)
            _users.Verify(x => x.CreateDataUser(It.Is<RegisterUser>(r => r.AcceptedLegalVersion == version), It.IsAny<CancellationToken>()), Times.Once);
        }

        // ---- US2: đăng nhập 2 lớp ----

        [Fact]
        public async Task DangNhap2Lop_GuiEmailMaDangNhap()
        {
            _auth.Setup(x => x.CheckPasswordSignInAsync(_user, "Abc123", false)).ReturnsAsync(SignInResult.TwoFactorRequired);

            var result = await _service.LoginAsync(new LoginDto { Email = _user.Email!, Password = "Abc123" });

            Assert.True(result.RequiresTwoFactor);
            AssertSentOnce("LoginTwoFactor");
            AssertCodeNeverLogged();
        }

        [Fact]
        public async Task DangNhap2Lop_GuiLoi_Nem1021Khong401()
        {
            _auth.Setup(x => x.CheckPasswordSignInAsync(_user, "Abc123", false)).ReturnsAsync(SignInResult.TwoFactorRequired);
            EmailFails();

            var ex = await Assert.ThrowsAsync<BusinessException>(
                () => _service.LoginAsync(new LoginDto { Email = _user.Email!, Password = "Abc123" }));

            Assert1021(ex);
            AssertCodeNeverLogged();
        }

        [Fact]
        public async Task DangNhapKhong2Lop_KhongGuiEmail()
        {
            _auth.Setup(x => x.CheckPasswordSignInAsync(_user, "Abc123", false)).ReturnsAsync(SignInResult.Success);
            _auth.Setup(x => x.GenerateJwtToken(_user)).ReturnsAsync(new InfoToken { AccessToken = "a", RefreshToken = "r" });

            await _service.LoginAsync(new LoginDto { Email = _user.Email!, Password = "Abc123" });

            Assert.Empty(_sent);
        }

        // ---- US3: gửi lại mã ----

        [Fact]
        public async Task GuiLaiMa_GuiEmailMaMoi()
        {
            _user.EmailConfirmed = false;

            await _service.ResendVerificationEmailAsync(_user.Email!);

            AssertSentOnce("ResendVerification");
            AssertCodeNeverLogged();
        }

        [Fact]
        public async Task GuiLaiMa_GuiLoi_Nem1021()
        {
            _user.EmailConfirmed = false;
            EmailFails();

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _service.ResendVerificationEmailAsync(_user.Email!));

            Assert1021(ex);
        }

        [Fact]
        public async Task GuiLaiMa_DaXacThuc_KhongGuiEmail()
        {
            await Assert.ThrowsAsync<AuthException>(() => _service.ResendVerificationEmailAsync(_user.Email!));

            Assert.Empty(_sent);
        }

        // ---- US4: bật 2 lớp ----

        [Fact]
        public async Task Bat2Lop_GuiEmailKichHoat()
        {
            await _service.Enable2FAAsync(_user.Id);

            AssertSentOnce("EnableTwoFactor");
            AssertCodeNeverLogged();
        }

        [Fact]
        public async Task Bat2Lop_GuiLoi_Nem1021Khong401()
        {
            EmailFails();

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _service.Enable2FAAsync(_user.Id));

            Assert1021(ex);
        }
    }
}
