using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Managers.Auths
{
    /// <summary>
    /// UserSoQuyManager — tên người dùng khi đăng ký (Figma "Đăng ký - final") và đăng nhập bằng email/tên người dùng
    /// </summary>
    public class UserSoQuyManagerTests
    {
        private readonly Mock<ILazyloadProvider> _lazyloadProvider = new();
        private readonly Mock<UserManager<UserEntity>> _userManager;
        private readonly UserSoQuyManager _manager;
        private UserEntity? _created;

        public UserSoQuyManagerTests()
        {
            _userManager = new Mock<UserManager<UserEntity>>(
                Mock.Of<IUserStore<UserEntity>>(), null!, null!, null!, null!, null!, null!, null!, null!);
            _userManager.Setup(x => x.CreateAsync(It.IsAny<UserEntity>(), It.IsAny<string>()))
                .Callback<UserEntity, string>((u, _) => _created = u)
                .ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.CreateAsync(It.IsAny<UserEntity>()))
                .Callback<UserEntity>(u => _created = u)
                .ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.AddLoginAsync(It.IsAny<UserEntity>(), It.IsAny<UserLoginInfo>())).ReturnsAsync(IdentityResult.Success);
            _userManager.Setup(x => x.AddToRoleAsync(It.IsAny<UserEntity>(), It.IsAny<string>())).ReturnsAsync(IdentityResult.Success);

            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());

            _lazyloadProvider.Setup(x => x.LazyGetRequiredService<UserManager<UserEntity>>()).Returns(_userManager.Object);
            _lazyloadProvider.Setup(x => x.LazyGetRequiredService<IUnitOfWork>()).Returns(Mock.Of<IUnitOfWork>());
            _lazyloadProvider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);

            _manager = new UserSoQuyManager(_lazyloadProvider.Object);
        }

        private static RegisterUser Register(string? userName) => new()
        {
            Email = "an@soquy.example",
            Password = "Abc123",
            FullName = "Nguyễn Văn An",
            UserName = userName,
        };

        [Fact]
        public async Task CreateDataUser_Google_TaoKhongMatKhauVaDaXacThucEmail()
        {
            await _manager.CreateDataUser(new RegisterUser
            {
                Email = "an@gmail.com",
                FullName = "Nguyễn Văn An",
                Provider = ProviderLogin.Google,
                ProviderKey = "google-sub-1",
            });

            // Hồi quy: trước đây gọi CreateAsync(user, "") → Identity trượt luật mật khẩu → lỗi 1010 khi đăng ký Google
            _userManager.Verify(x => x.CreateAsync(It.IsAny<UserEntity>()), Times.Once);
            _userManager.Verify(x => x.CreateAsync(It.IsAny<UserEntity>(), It.IsAny<string>()), Times.Never);
            Assert.True(_created!.EmailConfirmed);
            _userManager.Verify(x => x.AddLoginAsync(_created, It.Is<UserLoginInfo>(l => l.LoginProvider == "Google" && l.ProviderKey == "google-sub-1")), Times.Once);
        }

        [Fact]
        public async Task CreateDataUser_Email_KiemTraMatKhauVaChuaXacThucEmail()
        {
            await _manager.CreateDataUser(Register(null));

            _userManager.Verify(x => x.CreateAsync(It.IsAny<UserEntity>(), "Abc123"), Times.Once);
            _userManager.Verify(x => x.CreateAsync(It.IsAny<UserEntity>()), Times.Never);
            Assert.False(_created!.EmailConfirmed);
        }

        [Fact]
        public async Task CreateDataUser_WithUserName_SavesUserName()
        {
            await _manager.CreateDataUser(Register("an.nguyen_01"));

            Assert.Equal("an.nguyen_01", _created!.UserName);
            Assert.Equal("an@soquy.example", _created.Email);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public async Task CreateDataUser_NoUserName_FallsBackToEmail(string? userName)
        {
            await _manager.CreateDataUser(Register(userName));

            Assert.Equal("an@soquy.example", _created!.UserName);
        }

        [Theory]
        [InlineData("ab")]
        [InlineData("có dấu")]
        [InlineData("an nguyen")]
        [InlineData("an@nguyen")]
        public async Task CreateDataUser_InvalidUserName_Throws1017(string userName)
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(() => _manager.CreateDataUser(Register(userName)));

            Assert.Equal(ErrorCode.InvalidUserName, ex.ErrorCode);
            _userManager.Verify(x => x.CreateAsync(It.IsAny<UserEntity>(), It.IsAny<string>()), Times.Never);
        }

        [Fact]
        public async Task CreateDataUser_DuplicateEmail_Throws1006_KhongPhaiLoiMatKhau()
        {
            _userManager.Setup(x => x.FindByEmailAsync("an@soquy.example")).ReturnsAsync(new UserEntity { Email = "an@soquy.example" });

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _manager.CreateDataUser(Register(null)));

            Assert.Equal(ErrorCode.AccountAlreadyExists, ex.ErrorCode);
            _userManager.Verify(x => x.CreateAsync(It.IsAny<UserEntity>(), It.IsAny<string>()), Times.Never);
        }

        [Fact]
        public async Task CreateDataUser_IdentityDuplicateEmail_Throws1006()
        {
            // Hai yêu cầu cùng lúc: bước kiểm tra chưa thấy, Identity mới báo trùng
            _userManager.Setup(x => x.CreateAsync(It.IsAny<UserEntity>(), It.IsAny<string>()))
                .ReturnsAsync(IdentityResult.Failed(new IdentityError { Code = "DuplicateEmail", Description = "Email taken" }));

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _manager.CreateDataUser(Register(null)));

            Assert.Equal(ErrorCode.AccountAlreadyExists, ex.ErrorCode);
        }

        [Fact]
        public async Task CreateDataUser_IdentityPasswordError_Throws1010()
        {
            _userManager.Setup(x => x.CreateAsync(It.IsAny<UserEntity>(), It.IsAny<string>()))
                .ReturnsAsync(IdentityResult.Failed(new IdentityError { Code = "PasswordRequiresUpper", Description = "Upper" }));

            var ex = await Assert.ThrowsAsync<AuthException>(() => _manager.CreateDataUser(Register(null)));

            Assert.Equal(ErrorCode.InvalidPassword, ex.ErrorCode);
        }

        [Fact]
        public async Task CreateDataUser_DuplicateUserName_Throws1016()
        {
            _userManager.Setup(x => x.FindByNameAsync("an.nguyen")).ReturnsAsync(new UserEntity { UserName = "an.nguyen" });

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _manager.CreateDataUser(Register("an.nguyen")));

            Assert.Equal(ErrorCode.UserNameAlreadyExists, ex.ErrorCode);
            _userManager.Verify(x => x.CreateAsync(It.IsAny<UserEntity>(), It.IsAny<string>()), Times.Never);
        }

        [Fact]
        public async Task FindByEmailOrUserName_WithAt_SearchesByEmail()
        {
            var user = new UserEntity { Email = "an@soquy.example" };
            _userManager.Setup(x => x.FindByEmailAsync("an@soquy.example")).ReturnsAsync(user);

            Assert.Same(user, await _manager.FindByEmailOrUserNameAsync(" an@soquy.example "));
            _userManager.Verify(x => x.FindByNameAsync(It.IsAny<string>()), Times.Never);
        }

        [Fact]
        public async Task FindByEmailOrUserName_WithoutAt_SearchesByUserName()
        {
            var user = new UserEntity { UserName = "an.nguyen" };
            _userManager.Setup(x => x.FindByNameAsync("an.nguyen")).ReturnsAsync(user);

            Assert.Same(user, await _manager.FindByEmailOrUserNameAsync("an.nguyen"));
            _userManager.Verify(x => x.FindByEmailAsync(It.IsAny<string>()), Times.Never);
        }
    }
}
