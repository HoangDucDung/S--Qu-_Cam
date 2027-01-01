using System.Net;
using AutoMapper;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Services.Auths;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Integrations.Email;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Auths
{
    /// <summary>
    /// Quên mật khẩu: gửi mã (không lộ email), xác nhận mã → đặt mật khẩu ngẫu nhiên, đăng xuất mọi nơi,
    /// gửi mật khẩu qua email kèm lời khuyên đổi lại; mã / mật khẩu không vào log
    /// </summary>
    public class AuthServiceForgotPasswordTests
    {
        private const string Code = "123456";

        private readonly Mock<IUserSoQuyManager> _users = new();
        private readonly Mock<IAuthManager> _auth = new();
        private readonly Mock<IEmailService> _email = new();
        private readonly Mock<IRefreshTokenManager> _refresh = new();
        private readonly Mock<IUnitOfWork> _unitOfWork = new();
        private readonly Mock<ILogger> _logger = new();
        private readonly AuthService _service;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), Email = "an@example.com", FullName = "An" };
        private readonly List<EmailMessage> _sent = [];
        private string? _newPassword;

        public AuthServiceForgotPasswordTests()
        {
            var provider = new Mock<ILazyloadProvider>();
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(_logger.Object);
            _logger.Setup(x => x.IsEnabled(It.IsAny<LogLevel>())).Returns(true);
            provider.Setup(x => x.LazyGetRequiredService<IUserSoQuyManager>()).Returns(_users.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAuthManager>()).Returns(_auth.Object);
            provider.Setup(x => x.LazyGetRequiredService<IEmailService>()).Returns(_email.Object);
            provider.Setup(x => x.LazyGetRequiredService<IRefreshTokenManager>()).Returns(_refresh.Object);
            provider.Setup(x => x.LazyGetRequiredService<IUnitOfWork>()).Returns(_unitOfWork.Object);
            provider.Setup(x => x.LazyGetRequiredService<IMapper>()).Returns(TestMapper.Instance);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            provider.Setup(x => x.LazyGetRequiredService<IHttpContextAccessor>()).Returns(Mock.Of<IHttpContextAccessor>());

            _users.Setup(x => x.FindByEmailAsync(_user.Email!)).ReturnsAsync(_user);
            _users.Setup(x => x.ResetPasswordAsync(_user, It.IsAny<string>()))
                .Callback<UserEntity, string>((_, p) => _newPassword = p)
                .ReturnsAsync([]);
            _auth.Setup(x => x.GeneratePasswordResetCodeAsync(_user)).ReturnsAsync(Code);
            _email.Setup(x => x.SendEmailAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()))
                .Callback<EmailMessage, CancellationToken>((m, _) => _sent.Add(m))
                .Returns(Task.CompletedTask);

            _service = new AuthService(provider.Object);
        }

        private void EmailFails() =>
            _email.Setup(x => x.SendEmailAsync(It.IsAny<EmailMessage>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(new EmailSendException("smtp lỗi"));

        private void AssertNeverLogged(string secret)
        {
            foreach (var invocation in _logger.Invocations)
                foreach (var arg in invocation.Arguments)
                    Assert.DoesNotContain(secret, arg?.ToString() ?? string.Empty);
        }

        private void AssertNothingChanged()
        {
            _users.Verify(x => x.ResetPasswordAsync(It.IsAny<UserEntity>(), It.IsAny<string>()), Times.Never);
            _refresh.Verify(x => x.RevokeAllAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
            Assert.Empty(_sent);
        }

        // ---- Bước 1: gửi mã ----

        [Fact]
        public async Task GuiMa_EmailCoTaiKhoan_GuiEmailMaDatLai()
        {
            await _service.RequestPasswordResetAsync(new ForgotPasswordDto { Email = "  an@example.com " });

            var message = Assert.Single(_sent);
            Assert.Equal(_user.Email, message.To);
            Assert.Equal("ResetPasswordCode", message.Category);
            Assert.Equal("Mã đặt lại mật khẩu Sổ Quỹ", message.Subject);
            Assert.Contains(Code, message.TextBody);
            AssertNeverLogged(Code);
        }

        [Fact]
        public async Task GuiMa_EmailChuaDangKy_ThanhCongNhungKhongGuiGi()
        {
            await _service.RequestPasswordResetAsync(new ForgotPasswordDto { Email = "la@example.com" });

            Assert.Empty(_sent);
            _auth.Verify(x => x.GeneratePasswordResetCodeAsync(It.IsAny<UserEntity>()), Times.Never);
        }

        [Fact]
        public async Task GuiMa_EmailTrong_101()
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(
                () => _service.RequestPasswordResetAsync(new ForgotPasswordDto { Email = "  " }));

            Assert.Equal(ErrorCode.ContentIsEmpty, ex.ErrorCode);
            Assert.Empty(_sent);
        }

        [Fact]
        public async Task GuiMa_GuiEmailLoi_1021()
        {
            EmailFails();

            var ex = await Assert.ThrowsAsync<BusinessException>(
                () => _service.RequestPasswordResetAsync(new ForgotPasswordDto { Email = _user.Email! }));

            Assert.Equal(ErrorCode.EmailSendFailed, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.UnprocessableContent, ex.StatusCode);
            AssertNeverLogged(Code);
        }

        // ---- Bước 2: xác nhận mã ----

        [Fact]
        public async Task XacNhan_MaDung_DatMatKhauMoi_ThuHoiPhien_GuiMatKhauQuaEmail()
        {
            await _service.ResetPasswordWithCodeAsync(new ResetPasswordWithCodeDto { Email = _user.Email!, Code = Code });

            _auth.Verify(x => x.VerifyPasswordResetCodeAsync(_user, Code), Times.Once);
            Assert.NotNull(_newPassword);
            Assert.Equal(10, _newPassword!.Length);
            _refresh.Verify(x => x.RevokeAllAsync(_user.Id, It.IsAny<CancellationToken>()), Times.Once);
            _unitOfWork.Verify(x => x.CommitAsync(It.IsAny<CancellationToken>()), Times.Once);

            var message = Assert.Single(_sent);
            Assert.Equal(_user.Email, message.To);
            Assert.Equal("TemporaryPassword", message.Category);
            Assert.Equal("Mật khẩu mới Sổ Quỹ", message.Subject);
            Assert.Contains(_newPassword, message.TextBody);
            Assert.Contains(_newPassword, message.HtmlBody);
            Assert.Contains("Hồ sơ → Đổi mật khẩu", message.TextBody);
            AssertNeverLogged(_newPassword);
        }

        [Fact]
        public async Task XacNhan_MaSai_1022_KhongDoiGi()
        {
            _auth.Setup(x => x.VerifyPasswordResetCodeAsync(_user, "000000"))
                .ThrowsAsync(new BusinessException(ErrorCode.PasswordResetCodeInvalid, "sai"));

            var ex = await Assert.ThrowsAsync<BusinessException>(
                () => _service.ResetPasswordWithCodeAsync(new ResetPasswordWithCodeDto { Email = _user.Email!, Code = "000000" }));

            Assert.Equal(ErrorCode.PasswordResetCodeInvalid, ex.ErrorCode);
            AssertNothingChanged();
        }

        [Fact]
        public async Task XacNhan_SaiQuaNhieuLan_1023_KhongDoiGi()
        {
            _auth.Setup(x => x.VerifyPasswordResetCodeAsync(_user, "000000"))
                .ThrowsAsync(new BusinessException(ErrorCode.PasswordResetTooManyAttempts, "nhiều"));

            var ex = await Assert.ThrowsAsync<BusinessException>(
                () => _service.ResetPasswordWithCodeAsync(new ResetPasswordWithCodeDto { Email = _user.Email!, Code = "000000" }));

            Assert.Equal(ErrorCode.PasswordResetTooManyAttempts, ex.ErrorCode);
            AssertNothingChanged();
        }

        [Fact]
        public async Task XacNhan_EmailKhongCoTaiKhoan_1022()
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(
                () => _service.ResetPasswordWithCodeAsync(new ResetPasswordWithCodeDto { Email = "la@example.com", Code = Code }));

            Assert.Equal(ErrorCode.PasswordResetCodeInvalid, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.UnprocessableContent, ex.StatusCode);
            AssertNothingChanged();
        }

        [Fact]
        public async Task XacNhan_IdentityTuChoiMatKhau_1009_KhongGuiEmail()
        {
            _users.Setup(x => x.ResetPasswordAsync(_user, It.IsAny<string>())).ReturnsAsync(["lỗi"]);

            var ex = await Assert.ThrowsAsync<BusinessException>(
                () => _service.ResetPasswordWithCodeAsync(new ResetPasswordWithCodeDto { Email = _user.Email!, Code = Code }));

            Assert.Equal(ErrorCode.PasswordFailer, ex.ErrorCode);
            Assert.Empty(_sent);
            _refresh.Verify(x => x.RevokeAllAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact]
        public async Task XacNhan_GuiEmailLoi_1021_MatKhauKhongVaoLog()
        {
            EmailFails();

            var ex = await Assert.ThrowsAsync<BusinessException>(
                () => _service.ResetPasswordWithCodeAsync(new ResetPasswordWithCodeDto { Email = _user.Email!, Code = Code }));

            Assert.Equal(ErrorCode.EmailSendFailed, ex.ErrorCode);
            Assert.NotNull(_newPassword);
            AssertNeverLogged(_newPassword!);
        }
    }
}
