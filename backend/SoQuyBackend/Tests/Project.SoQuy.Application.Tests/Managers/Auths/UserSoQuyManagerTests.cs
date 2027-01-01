using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Managers.Auths
{
    /// <summary>
    /// Quy tắc tìm, nối và tạo tài khoản từ danh tính Google / Apple (bảng trong specs/002-dang-ky-dang-nhap/data-model.md)
    /// </summary>
    public class UserSoQuyManagerTests
    {
        private const string Email = "an@example.com";
        private static readonly DateTime Now = new(2027, 1, 1, 8, 30, 0, DateTimeKind.Utc);

        private readonly Mock<UserManager<UserEntity>> _userManager;
        private readonly UserSoQuyManager _manager;
        private UserEntity? _created;

        public UserSoQuyManagerTests()
        {
            _userManager = new Mock<UserManager<UserEntity>>(
                Mock.Of<IUserStore<UserEntity>>(), null!, null!, null!, null!, null!, null!, null!, null!);
            _userManager.Setup(x => x.CreateAsync(It.IsAny<UserEntity>()))
                .Callback<UserEntity>(u => _created = u)
                .ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.AddLoginAsync(It.IsAny<UserEntity>(), It.IsAny<UserLoginInfo>())).ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.AddToRoleAsync(It.IsAny<UserEntity>(), It.IsAny<string>())).ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.SetEmailAsync(It.IsAny<UserEntity>(), It.IsAny<string?>())).ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.GetLoginsAsync(It.IsAny<UserEntity>())).ReturnsAsync([]);

            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<UserManager<UserEntity>>()).Returns(_userManager.Object);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            _manager = new UserSoQuyManager(provider.Object) { Clock = () => Now };
        }

        private static ExternalIdentity Google(string? email = Email) =>
            new() { Provider = ProviderLogin.Google, Subject = "google-1", VerifiedEmail = email, Name = "An" };

        private UserEntity ExistingUser(bool emailConfirmed, string email = Email)
        {
            var user = new UserEntity { Id = Guid.NewGuid(), Email = email, EmailConfirmed = emailConfirmed };
            _userManager.Setup(x => x.FindByEmailAsync(Email)).ReturnsAsync(user);
            return user;
        }

        private void VerifyLinked(UserEntity user, Times times) =>
            _userManager.Verify(x => x.AddLoginAsync(user, It.Is<UserLoginInfo>(l => l.LoginProvider == "Google" && l.ProviderKey == "google-1")), times);

        // ---------- Tìm và nối ----------

        [Fact]
        public async Task KhopSub_VaoDungTaiKhoan_KhongXemEmail()
        {
            var user = new UserEntity { Id = Guid.NewGuid(), Email = "email-cu@example.com" };
            _userManager.Setup(x => x.FindByLoginAsync("Google", "google-1")).ReturnsAsync(user);

            Assert.Same(user, await _manager.FindOrLinkAsync(Google("email-moi@example.com")));
            _userManager.Verify(x => x.FindByEmailAsync(It.IsAny<string>()), Times.Never);
            VerifyLinked(user, Times.Never());
        }

        [Fact]
        public async Task EmailDaXacMinh_KhopTaiKhoanApple_NoiThemGoogle()
        {
            var user = ExistingUser(emailConfirmed: true);
            _userManager.Setup(x => x.GetLoginsAsync(user)).ReturnsAsync([new UserLoginInfo("Apple", "apple-1", null)]);

            Assert.Same(user, await _manager.FindOrLinkAsync(Google()));
            VerifyLinked(user, Times.Once());
        }

        [Fact]
        public async Task TaiKhoanChuaXacThucEmail_KhongNoi()
        {
            var user = ExistingUser(emailConfirmed: false);

            Assert.Null(await _manager.FindOrLinkAsync(Google()));
            VerifyLinked(user, Times.Never());
        }

        [Fact]
        public async Task TaiKhoanDaCoGoogleKhac_KhongNoi()
        {
            var user = ExistingUser(emailConfirmed: true);
            _userManager.Setup(x => x.GetLoginsAsync(user)).ReturnsAsync([new UserLoginInfo("Google", "google-khac", null)]);

            Assert.Null(await _manager.FindOrLinkAsync(Google()));
            VerifyLinked(user, Times.Never());
        }

        [Fact]
        public async Task EmailChiKhacDau_MySqlCoiLaTrung_KhongNoi()
        {
            // utf8mb4_0900_ai_ci trả về tài khoản này khi tìm "an@example.com"
            var user = ExistingUser(emailConfirmed: true, email: "án@example.com");

            Assert.Null(await _manager.FindOrLinkAsync(Google()));
            VerifyLinked(user, Times.Never());
        }

        [Fact]
        public async Task KhongCoEmailDaXacMinh_LaNguoiMoi()
        {
            Assert.Null(await _manager.FindOrLinkAsync(Google(email: null)));
            _userManager.Verify(x => x.FindByEmailAsync(It.IsAny<string>()), Times.Never);
        }

        [Fact]
        public async Task IdentityTuChoiNoi_Loi1007()
        {
            ExistingUser(emailConfirmed: true);
            _userManager.Setup(x => x.AddLoginAsync(It.IsAny<UserEntity>(), It.IsAny<UserLoginInfo>()))
                .ReturnsAsync(IdentityResult.Failed(new IdentityError { Code = "LoginAlreadyAssociated" }));

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _manager.FindOrLinkAsync(Google()));

            Assert.Equal(ErrorCode.RegistrationFailed, ex.ErrorCode);
        }

        // ---------- Tạo mới ----------

        [Fact]
        public async Task TaoMoi_LuuTenEmailDieuKhoan_CachDangNhap_VaiTro()
        {
            var identity = Google();
            identity.Name = "  Nguyễn An ";

            var user = await _manager.CreateFromExternalAsync(identity);

            Assert.Same(_created, user);
            Assert.Equal("Nguyễn An", user.FullName);
            Assert.Equal(Email, user.Email);
            Assert.True(user.EmailConfirmed);
            Assert.Equal(user.Id.ToString("N"), user.UserName);
            Assert.Equal(LegalConstants.CurrentVersion, user.LegalAcceptedVersion);
            Assert.Equal(Now, user.LegalAcceptedAt);
            Assert.Null(user.AvatarUrl);
            VerifyLinked(user, Times.Once());
            _userManager.Verify(x => x.AddToRoleAsync(user, RoleConstants.Customer), Times.Once);
        }

        [Fact]
        public async Task TaoMoi_KhongCoEmail_DeTrong()
        {
            var user = await _manager.CreateFromExternalAsync(Google(email: null));

            Assert.Null(user.Email);
            Assert.False(user.EmailConfirmed);
        }

        [Fact]
        public async Task TaoMoi_EmailThuocTaiKhoanDaXacThuc_DeTrongEmail()
        {
            var owner = ExistingUser(emailConfirmed: true);

            var user = await _manager.CreateFromExternalAsync(Google());

            Assert.Null(user.Email);
            _userManager.Verify(x => x.SetEmailAsync(owner, It.IsAny<string?>()), Times.Never);
        }

        [Fact]
        public async Task TaoMoi_EmailOTaiKhoanChuaXacThuc_GoKhoiTaiKhoanCu()
        {
            var squatter = ExistingUser(emailConfirmed: false);

            var user = await _manager.CreateFromExternalAsync(Google());

            _userManager.Verify(x => x.SetEmailAsync(squatter, null), Times.Once);
            Assert.Equal(Email, user.Email);
            Assert.True(user.EmailConfirmed);
        }

        [Theory]
        [InlineData("")]
        [InlineData("   ")]
        public async Task TaoMoi_KhongCoTen_DungTenTam(string name)
        {
            var identity = Google();
            identity.Name = name;

            var user = await _manager.CreateFromExternalAsync(identity);

            Assert.Equal("Thành viên mới", user.FullName);
            Assert.Equal(UserFieldConstants.DefaultFullName, user.FullName);
        }

        [Fact]
        public async Task TaoMoi_IdentityTuChoi_Loi1007()
        {
            _userManager.Setup(x => x.CreateAsync(It.IsAny<UserEntity>()))
                .ReturnsAsync(IdentityResult.Failed(new IdentityError { Code = "InvalidUserName" }));

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _manager.CreateFromExternalAsync(Google()));

            Assert.Equal(ErrorCode.RegistrationFailed, ex.ErrorCode);
        }

        // ---------- Đồng ý điều khoản sau khi có tài khoản ----------

        [Fact]
        public async Task AcceptLegal_DatPhienBanThoiDiem_LuuQuaIdentity()
        {
            _userManager.Setup(x => x.UpdateAsync(It.IsAny<UserEntity>())).ReturnsAsync(IdentityResult.Success);
            var user = new UserEntity { Id = Guid.NewGuid() };

            await _manager.AcceptLegalAsync(user, LegalConstants.CurrentVersion);

            Assert.Equal(LegalConstants.CurrentVersion, user.LegalAcceptedVersion);
            Assert.Equal(Now, user.LegalAcceptedAt);
            _userManager.Verify(x => x.UpdateAsync(user), Times.Once);
        }
    }
}
