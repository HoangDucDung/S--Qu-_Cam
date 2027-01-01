using System.Net;
using AutoMapper;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Services.Auths;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Entities.Auths;
using Project.SoQuy.Domain.Integrations.Apple;
using Project.SoQuy.Domain.Integrations.Google;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Models.Integrations.Apple;
using Project.SoQuy.Domain.Models.Integrations.Google;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Auths
{
    /// <summary>
    /// Đăng nhập và tạo tài khoản bằng Google / Apple, làm mới token, đăng xuất, chuyển kết quả Apple về app Android
    /// </summary>
    public class AuthServiceTests
    {
        private const string Email = "an@example.com";

        private readonly Mock<IGoogleService> _google = new();
        private readonly Mock<IAppleService> _apple = new();
        private readonly Mock<IUserSoQuyManager> _users = new();
        private readonly Mock<IAuthManager> _auth = new();
        private readonly Mock<IRefreshTokenManager> _tokens = new();
        private readonly Mock<IUnitOfWork> _unitOfWork = new();
        private readonly AuthService _service;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), Email = Email, FullName = "An", EmailConfirmed = true };

        public AuthServiceTests()
        {
            _google.Setup(x => x.ValidateIdTokenAsync("token", It.IsAny<CancellationToken>()))
                .ReturnsAsync(new GoogleUserInfo { Sub = "google-1", Email = Email, EmailVerified = true, Name = " Nguyễn An " });
            _apple.Setup(x => x.ValidateIdentityTokenAsync("token", "nonce", It.IsAny<CancellationToken>()))
                .ReturnsAsync(new AppleUserInfo { Sub = "apple-1", Email = Email, EmailVerified = true });
            _auth.Setup(x => x.GenerateJwtToken(_user, It.IsAny<Guid>()))
                .ReturnsAsync(new InfoToken { AccessToken = "a", RefreshToken = "r", UserId = _user.Id, FullName = "An", Email = Email });

            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<IGoogleService>()).Returns(_google.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAppleService>()).Returns(_apple.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAppleConfig>()).Returns(Mock.Of<IAppleConfig>(c => c.AppReturnUrl == "soquy://auth/apple"));
            provider.Setup(x => x.LazyGetRequiredService<IUserSoQuyManager>()).Returns(_users.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAuthManager>()).Returns(_auth.Object);
            provider.Setup(x => x.LazyGetRequiredService<IRefreshTokenManager>()).Returns(_tokens.Object);
            provider.Setup(x => x.LazyGetRequiredService<IUnitOfWork>()).Returns(_unitOfWork.Object);
            provider.Setup(x => x.LazyGetRequiredService<IMapper>()).Returns(TestMapper.Instance);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            _service = new AuthService(provider.Object);
        }

        private void AccountExists() => _users.Setup(x => x.FindOrLinkAsync(It.IsAny<ExternalIdentity>())).ReturnsAsync(_user);

        private static RegisterGoogleDto Register(string? version = null) =>
            new() { Token = "token", FullName = "Nguyễn An", AcceptedLegalVersion = version ?? LegalConstants.CurrentVersion };

        private void VerifyNothingWritten()
        {
            _users.Verify(x => x.CreateFromExternalAsync(It.IsAny<ExternalIdentity>(), It.IsAny<string>()), Times.Never);
            _unitOfWork.Verify(x => x.CommitAsync(It.IsAny<CancellationToken>()), Times.Never);
            _unitOfWork.Verify(x => x.BeginTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
        }

        // ---------- Đăng nhập ----------

        [Fact]
        public async Task Google_ChuaCoTaiKhoan_YeuCauXacNhan_KhongLuuGi()
        {
            var result = await _service.LoginGoogleAsync(new LoginGoogleDto { Token = "token" });

            Assert.True(result.RequiresRegistration);
            Assert.Equal("Nguyễn An", result.FullName);
            Assert.Equal(Email, result.Email);
            Assert.Equal(string.Empty, result.AccessToken);
            Assert.Equal(string.Empty, result.RefreshToken);
            Assert.Equal(Guid.Empty, result.UserId);
            Assert.Equal(LegalConstants.CurrentVersion, result.LegalVersion);
            VerifyNothingWritten();
        }

        [Fact]
        public async Task Apple_ChuaCoTaiKhoan_YeuCauXacNhan_TenRong()
        {
            var result = await _service.LoginAppleAsync(new LoginAppleDto { IdentityToken = "token", Nonce = "nonce" });

            Assert.True(result.RequiresRegistration);
            Assert.Equal(string.Empty, result.FullName);
            VerifyNothingWritten();
        }

        [Fact]
        public async Task CoTaiKhoan_CapToken_PhienMoiMoiLanDangNhap()
        {
            AccountExists();
            var sessions = new List<Guid>();
            _tokens.Setup(x => x.CreateAsync(_user.Id, It.IsAny<Guid>(), "r", "a", null, null, It.IsAny<CancellationToken>()))
                .Callback<Guid, Guid, string, string, string?, RefreshTokenEntity?, CancellationToken>((_, s, _, _, _, _, _) => sessions.Add(s))
                .Returns(Task.CompletedTask);

            var result = await _service.LoginGoogleAsync(new LoginGoogleDto { Token = "token" });
            await _service.LoginAppleAsync(new LoginAppleDto { IdentityToken = "token", Nonce = "nonce" });

            Assert.False(result.RequiresRegistration);
            Assert.Equal(string.Empty, result.LegalVersion);
            Assert.Equal("a", result.AccessToken);
            Assert.Equal(_user.Id, result.UserId);
            Assert.Equal(2, sessions.Distinct().Count());
            _auth.Verify(x => x.GenerateJwtToken(_user, sessions[0]), Times.Once);
        }

        [Fact]
        public async Task EmailChuaXacMinh_KhongDuaChoBuocTim_KhongTraVeApp()
        {
            _google.Setup(x => x.ValidateIdTokenAsync("token", It.IsAny<CancellationToken>()))
                .ReturnsAsync(new GoogleUserInfo { Sub = "google-1", Email = Email, EmailVerified = false, Name = "An" });

            var result = await _service.LoginGoogleAsync(new LoginGoogleDto { Token = "token" });

            Assert.Equal(string.Empty, result.Email);
            _users.Verify(x => x.FindOrLinkAsync(It.Is<ExternalIdentity>(i =>
                i.VerifiedEmail == null && i.Subject == "google-1" && i.Provider == ProviderLogin.Google)), Times.Once);
        }

        [Fact]
        public async Task TokenSai_Loi1002()
        {
            var google = await Assert.ThrowsAsync<AuthException>(() => _service.LoginGoogleAsync(new LoginGoogleDto { Token = "sai" }));
            var apple = await Assert.ThrowsAsync<AuthException>(() => _service.LoginAppleAsync(new LoginAppleDto { IdentityToken = "sai" }));

            Assert.Equal(ErrorCode.InvalidToken, google.ErrorCode);
            Assert.Equal(ErrorCode.InvalidToken, apple.ErrorCode);
        }

        [Fact]
        public async Task HaiMayNoiCungLuc_TimLaiMotLan()
        {
            _users.SetupSequence(x => x.FindOrLinkAsync(It.IsAny<ExternalIdentity>()))
                .ThrowsAsync(new DuplicateKeyException("trùng"))
                .ReturnsAsync(_user);

            Assert.Equal("a", (await _service.LoginGoogleAsync(new LoginGoogleDto { Token = "token" })).AccessToken);
        }

        // ---------- Xác nhận tạo tài khoản ----------

        [Fact]
        public async Task XacNhan_TaoTrongTransaction_DangNhapLuon()
        {
            _users.Setup(x => x.CreateFromExternalAsync(It.Is<ExternalIdentity>(i => i.Subject == "google-1"), "Nguyễn An")).ReturnsAsync(_user);

            var result = await _service.RegisterGoogleAsync(Register());

            Assert.Equal("a", result.AccessToken);
            _unitOfWork.Verify(x => x.BeginTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
            _unitOfWork.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task XacNhanApple_KiemLaiTokenVaNonce()
        {
            _users.Setup(x => x.CreateFromExternalAsync(It.Is<ExternalIdentity>(i => i.Provider == ProviderLogin.Apple && i.Subject == "apple-1"), "An"))
                .ReturnsAsync(_user);

            var result = await _service.RegisterAppleAsync(new RegisterAppleDto
            {
                IdentityToken = "token", Nonce = "nonce", FullName = "An", AcceptedLegalVersion = LegalConstants.CurrentVersion,
            });

            Assert.Equal("a", result.AccessToken);
            await Assert.ThrowsAsync<AuthException>(() => _service.RegisterAppleAsync(new RegisterAppleDto
            {
                IdentityToken = "token", Nonce = "sai", FullName = "An", AcceptedLegalVersion = LegalConstants.CurrentVersion,
            }));
        }

        [Fact]
        public async Task XacNhan_DaCoTaiKhoan_DangNhap_KhongTaoThem()
        {
            AccountExists();

            var result = await _service.RegisterGoogleAsync(Register(version: "ban-cu"));

            Assert.Equal(_user.Id, result.UserId);
            _users.Verify(x => x.CreateFromExternalAsync(It.IsAny<ExternalIdentity>(), It.IsAny<string>()), Times.Never);
            Assert.Equal("An", _user.FullName);
        }

        [Fact]
        public async Task XacNhan_DieuKhoanDaDoi_409_3131_KhongLuuGi()
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(() => _service.RegisterGoogleAsync(Register(version: "2020-01-01")));

            Assert.Equal(ErrorCode.LegalVersionOutdated, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.Conflict, ex.StatusCode);
            VerifyNothingWritten();
        }

        [Theory]
        [InlineData(true)]  // trùng khi Identity lưu
        [InlineData(false)] // trùng khi commit
        public async Task BamNhieuLan_TrungKhoa_Rollback_VaoTaiKhoanDaCo(bool failOnCreate)
        {
            _users.SetupSequence(x => x.FindOrLinkAsync(It.IsAny<ExternalIdentity>())).ReturnsAsync((UserEntity?)null).ReturnsAsync(_user);
            if (failOnCreate)
                _users.Setup(x => x.CreateFromExternalAsync(It.IsAny<ExternalIdentity>(), It.IsAny<string>())).ThrowsAsync(new DuplicateKeyException("trùng"));
            else
                _unitOfWork.Setup(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>())).ThrowsAsync(new DuplicateKeyException("trùng"));

            var result = await _service.RegisterGoogleAsync(Register());

            Assert.Equal(_user.Id, result.UserId);
            _unitOfWork.Verify(x => x.RollbackTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task TrungKhoa_NhungKhongTimThayTaiKhoan_1007()
        {
            _users.Setup(x => x.CreateFromExternalAsync(It.IsAny<ExternalIdentity>(), It.IsAny<string>())).ThrowsAsync(new DuplicateKeyException("trùng"));

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _service.RegisterGoogleAsync(Register()));

            Assert.Equal(ErrorCode.RegistrationFailed, ex.ErrorCode);
        }

        [Fact]
        public async Task TaoLoiKhac_Rollback_NemLai()
        {
            _users.Setup(x => x.CreateFromExternalAsync(It.IsAny<ExternalIdentity>(), It.IsAny<string>())).ThrowsAsync(new InvalidOperationException());

            await Assert.ThrowsAsync<InvalidOperationException>(() => _service.RegisterGoogleAsync(Register()));

            _unitOfWork.Verify(x => x.RollbackTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
            _unitOfWork.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
        }

        // ---------- Làm mới, đăng xuất ----------

        [Fact]
        public async Task LamMoi_GiuNguyenPhien()
        {
            var old = new RefreshTokenEntity { Id = Guid.NewGuid(), UserId = _user.Id, SessionId = Guid.NewGuid() };
            _tokens.Setup(x => x.ConsumeAsync("r0", "a0", It.IsAny<CancellationToken>())).ReturnsAsync(old);
            _users.Setup(x => x.FindByIdAsync(_user.Id)).ReturnsAsync(_user);

            var result = await _service.RefreshTokenAsync(new RefreshTokenRequestDto { RefreshToken = "r0", AccessToken = "a0", DeviceName = "iPhone" });

            Assert.Equal("r", result.RefreshToken);
            _auth.Verify(x => x.GenerateJwtToken(_user, old.SessionId), Times.Once);
            _tokens.Verify(x => x.CreateAsync(_user.Id, old.SessionId, "r", "a", "iPhone", old, It.IsAny<CancellationToken>()), Times.Once);
            _unitOfWork.Verify(x => x.CommitAsync(It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task LamMoi_TaiKhoanDaXoa_1003()
        {
            _tokens.Setup(x => x.ConsumeAsync("r0", "a0", It.IsAny<CancellationToken>())).ReturnsAsync(new RefreshTokenEntity { UserId = Guid.NewGuid() });

            var ex = await Assert.ThrowsAsync<AuthException>(() =>
                _service.RefreshTokenAsync(new RefreshTokenRequestDto { RefreshToken = "r0", AccessToken = "a0" }));

            Assert.Equal(ErrorCode.AccountNotFound, ex.ErrorCode);
            _unitOfWork.Verify(x => x.CommitAsync(It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact]
        public async Task DangXuat_ThuHoiPhienCuaMayNay()
        {
            await _service.LogoutAsync(new RefreshTokenRequestDto { RefreshToken = "r0" });

            _tokens.Verify(x => x.RevokeSessionAsync("r0", It.IsAny<CancellationToken>()), Times.Once);
        }

        // ---------- Apple trên Android ----------

        [Fact]
        public void AppleAndroid_ThanhCong_ChuyenTokenVaTen()
        {
            var url = _service.BuildAppleAppRedirect(new AppleCallbackDto
            {
                State = "s 1", IdToken = "h.p.s", User = """{"name":{"firstName":"An","lastName":"Nguyễn"},"email":"an@example.com"}""",
            });

            Assert.Equal($"soquy://auth/apple#state=s%201&id_token=h.p.s&name={Uri.EscapeDataString("Nguyễn An")}", url);
        }

        [Theory]
        [InlineData("user_cancelled_authorize", "canceled")]
        [InlineData("invalid_request", "failed")]
        public void AppleAndroid_AppleBaoLoi(string error, string expected)
        {
            Assert.Equal($"soquy://auth/apple#state=s&error={expected}",
                _service.BuildAppleAppRedirect(new AppleCallbackDto { State = "s", Error = error, IdToken = "h.p.s" }));
        }

        [Fact]
        public void AppleAndroid_ThieuHoacQuaDai_BaoFailed()
        {
            Assert.Equal("soquy://auth/apple#error=failed", _service.BuildAppleAppRedirect(new AppleCallbackDto()));
            Assert.Equal("soquy://auth/apple#error=failed",
                _service.BuildAppleAppRedirect(new AppleCallbackDto { State = new string('s', 129), IdToken = new string('t', 4097) }));
        }

        [Theory]
        [InlineData("khong-phai-json")]
        [InlineData("[]")]
        [InlineData("{\"name\":\"An\"}")]
        [InlineData("{\"name\":{\"firstName\":1}}")]
        public void AppleAndroid_TenSaiDang_VanDangNhapDuoc(string user)
        {
            Assert.Equal("soquy://auth/apple#state=s&id_token=h.p.s",
                _service.BuildAppleAppRedirect(new AppleCallbackDto { State = "s", IdToken = "h.p.s", User = user }));
        }

        [Fact]
        public void AppleAndroid_GiaTriKhongChenThemThamSo()
        {
            var url = _service.BuildAppleAppRedirect(new AppleCallbackDto { State = "s&id_token=gia#x", IdToken = "h.p.s" });

            Assert.Equal("soquy://auth/apple#state=s%26id_token%3Dgia%23x&id_token=h.p.s", url);
        }
    }
}
