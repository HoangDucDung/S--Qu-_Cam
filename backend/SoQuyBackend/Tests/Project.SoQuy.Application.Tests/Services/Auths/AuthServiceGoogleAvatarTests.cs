using AutoMapper;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Services.Auths;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Integrations.Email;
using Project.SoQuy.Domain.Integrations.Google;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Models.Integrations.Google;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Application.Tests.Services.Auths
{
    /// <summary>
    /// Đăng nhập Google: ảnh người dùng TỰ tải lên không bị ảnh Google ghi đè
    /// </summary>
    public class AuthServiceGoogleAvatarTests
    {
        private const string GooglePicture = "https://lh3.googleusercontent.com/a/new";

        private readonly Mock<IUserSoQuyManager> _users = new();
        private readonly Mock<IAuthRepository> _authRepository = new();
        private readonly AuthService _service;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), Email = "an@example.com", FullName = "An", EmailConfirmed = true };

        public AuthServiceGoogleAvatarTests()
        {
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            var google = new Mock<IGoogleService>();
            google.Setup(x => x.GetGoogleUserInfoByTokenAsync("token", It.IsAny<CancellationToken>()))
                .ReturnsAsync(new GoogleUserInfo { Email = _user.Email, Name = "An", Sub = "sub-1", Picture = GooglePicture });
            var auth = new Mock<IAuthManager>();
            auth.Setup(x => x.GenerateJwtToken(_user)).ReturnsAsync(new InfoToken { AccessToken = "a", RefreshToken = "r" });

            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<IGoogleService>()).Returns(google.Object);
            provider.Setup(x => x.LazyGetRequiredService<IUserSoQuyManager>()).Returns(_users.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAuthManager>()).Returns(auth.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAuthRepository>()).Returns(_authRepository.Object);
            provider.Setup(x => x.LazyGetRequiredService<IEmailService>()).Returns(Mock.Of<IEmailService>());
            provider.Setup(x => x.LazyGetRequiredService<IRefreshTokenManager>()).Returns(Mock.Of<IRefreshTokenManager>());
            provider.Setup(x => x.LazyGetRequiredService<IUnitOfWork>()).Returns(Mock.Of<IUnitOfWork>());
            provider.Setup(x => x.LazyGetRequiredService<IMapper>()).Returns(TestMapper.Instance);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            provider.Setup(x => x.LazyGetRequiredService<IHttpContextAccessor>()).Returns(Mock.Of<IHttpContextAccessor>());

            _users.Setup(x => x.FindByEmailAsync(_user.Email!)).ReturnsAsync(_user);
            _service = new AuthService(provider.Object);
        }

        [Fact]
        public async Task TaiKhoanMoi_TruyenPhienBanDieuKhoan()
        {
            _users.Setup(x => x.FindByEmailAsync(_user.Email!)).ReturnsAsync((UserEntity?)null);
            _users.Setup(x => x.CreateDataUser(It.IsAny<RegisterUser>(), It.IsAny<CancellationToken>())).ReturnsAsync(_user);

            await _service.LoginGoogleAsync(new LoginGoogleDto { Token = "token", AcceptedLegalVersion = "2026-12-15" });

            _users.Verify(x => x.CreateDataUser(It.Is<RegisterUser>(r => r.AcceptedLegalVersion == "2026-12-15"), It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task TaiKhoanCoSan_KhongDoiDuLieuDongY()
        {
            _user.LegalAcceptedVersion = "2025-01-01";

            await _service.LoginGoogleAsync(new LoginGoogleDto { Token = "token", AcceptedLegalVersion = "2026-12-15" });

            // Đăng nhập lại không tạo user, không chạm phiên bản đã đồng ý
            _users.Verify(x => x.CreateDataUser(It.IsAny<RegisterUser>(), It.IsAny<CancellationToken>()), Times.Never);
            _users.Verify(x => x.AcceptLegalAsync(It.IsAny<UserEntity>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
            Assert.Equal("2025-01-01", _user.LegalAcceptedVersion);
        }

        [Fact]
        public async Task DaTuTaiAnh_GoogleKhongGhiDe()
        {
            _user.AvatarStoredFileName = $"avatars/{_user.Id}/x.jpg";
            _user.AvatarUrl = $"/media/avatars/{_user.Id}/x.jpg";

            await _service.LoginGoogleAsync(new LoginGoogleDto { Token = "token" });

            Assert.Equal($"/media/avatars/{_user.Id}/x.jpg", _user.AvatarUrl);
            _authRepository.Verify(x => x.UpdateAsync(It.IsAny<UserEntity>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact]
        public async Task ChuaTuTaiAnh_DungAnhGoogle()
        {
            _user.AvatarUrl = "https://lh3.googleusercontent.com/a/old";

            await _service.LoginGoogleAsync(new LoginGoogleDto { Token = "token" });

            Assert.Equal(GooglePicture, _user.AvatarUrl);
            _authRepository.Verify(x => x.UpdateAsync(_user, It.IsAny<CancellationToken>()), Times.Once);
        }
    }
}
