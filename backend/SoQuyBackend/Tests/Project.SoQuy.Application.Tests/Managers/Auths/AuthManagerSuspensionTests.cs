using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Managers.Auths
{
    /// <summary>
    /// Tài khoản bị khoá (kiểm duyệt quyết định "ban"): mọi luồng cấp token đi qua GenerateJwtToken đều dừng với 1024
    /// </summary>
    public class AuthManagerSuspensionTests
    {
        private readonly Mock<UserManager<UserEntity>> _userManager;
        private readonly AuthManager _manager;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), Email = "an@example.com" };

        public AuthManagerSuspensionTests()
        {
            _userManager = new Mock<UserManager<UserEntity>>(
                Mock.Of<IUserStore<UserEntity>>(), null!, null!, null!, null!, null!, null!, null!, null!);
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<UserManager<UserEntity>>()).Returns(_userManager.Object);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            _manager = new AuthManager(provider.Object);
        }

        [Fact]
        public async Task TaiKhoanBiKhoa_KhongCapToken_1024()
        {
            _userManager.Setup(x => x.IsLockedOutAsync(_user)).ReturnsAsync(true);

            var ex = await Assert.ThrowsAsync<AuthException>(() => _manager.GenerateJwtToken(_user));

            Assert.Equal(ErrorCode.AccountSuspended, ex.ErrorCode);
            _userManager.Verify(x => x.GetRolesAsync(It.IsAny<UserEntity>()), Times.Never);
        }
    }
}
