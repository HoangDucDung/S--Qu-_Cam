using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Application.Tests.Managers.Auths
{
    /// <summary>
    /// lưu phiên bản văn bản pháp lý đã đồng ý khi tạo tài khoản và khi người dùng bấm Đồng ý
    /// </summary>
    public class UserSoQuyManagerLegalTests
    {
        private static readonly DateTime Now = new(2026, 12, 15, 8, 30, 0, DateTimeKind.Utc);

        private readonly Mock<UserManager<UserEntity>> _userManager;
        private readonly UserSoQuyManager _manager;
        private UserEntity? _created;

        public UserSoQuyManagerLegalTests()
        {
            _userManager = new Mock<UserManager<UserEntity>>(
                Mock.Of<IUserStore<UserEntity>>(), null!, null!, null!, null!, null!, null!, null!, null!);
            _userManager.Setup(x => x.CreateAsync(It.IsAny<UserEntity>(), It.IsAny<string>()))
                .Callback<UserEntity, string>((u, _) => _created = u)
                .ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.AddLoginAsync(It.IsAny<UserEntity>(), It.IsAny<UserLoginInfo>())).ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.AddToRoleAsync(It.IsAny<UserEntity>(), It.IsAny<string>())).ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.UpdateAsync(It.IsAny<UserEntity>())).ReturnsAsync(IdentityResult.Success);

            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());

            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<UserManager<UserEntity>>()).Returns(_userManager.Object);
            provider.Setup(x => x.LazyGetRequiredService<IUnitOfWork>()).Returns(Mock.Of<IUnitOfWork>());
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);

            _manager = new UserSoQuyManager(provider.Object) { Clock = () => Now };
        }

        private static RegisterUser Register(string? acceptedVersion) => new()
        {
            Email = "an@soquy.example",
            Password = "Abc123",
            FullName = "An",
            AcceptedLegalVersion = acceptedVersion,
        };

        [Fact]
        public async Task CreateDataUser_DungPhienBanHienHanh_LuuPhienBanVaThoiDiem()
        {
            await _manager.CreateDataUser(Register(LegalConstants.CurrentVersion));

            Assert.Equal(LegalConstants.CurrentVersion, _created!.LegalAcceptedVersion);
            Assert.Equal(Now, _created.LegalAcceptedAt);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("2025-01-01")]
        public async Task CreateDataUser_ThieuHoacSaiPhienBan_ChuaDongY(string? version)
        {
            await _manager.CreateDataUser(Register(version));

            Assert.Null(_created!.LegalAcceptedVersion);
            Assert.Null(_created.LegalAcceptedAt);
        }

        [Fact]
        public async Task AcceptLegal_DatPhienBanThoiDiem_LuuQuaIdentity()
        {
            var user = new UserEntity { Id = Guid.NewGuid() };

            await _manager.AcceptLegalAsync(user, LegalConstants.CurrentVersion);

            Assert.Equal(LegalConstants.CurrentVersion, user.LegalAcceptedVersion);
            Assert.Equal(Now, user.LegalAcceptedAt);
            _userManager.Verify(x => x.UpdateAsync(user), Times.Once);
        }
    }
}
