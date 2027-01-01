using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Auths
{
    /// <summary>
    /// <c>UserSoQuyManager.SetAvatarAsync</c>: gán khoá tệp + URL, lưu qua Identity; lưu lỗi → BusinessException
    /// </summary>
    public class UserSoQuyManagerAvatarTests
    {
        private readonly Mock<UserManager<UserEntity>> _identity;
        private readonly UserSoQuyManager _manager;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), AvatarUrl = "https://lh3.googleusercontent.com/a/x" };

        public UserSoQuyManagerAvatarTests()
        {
            _identity = new Mock<UserManager<UserEntity>>(
                Mock.Of<IUserStore<UserEntity>>(), null!, null!, null!, null!, null!, null!, null!, null!);
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<UserManager<UserEntity>>()).Returns(_identity.Object);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            _manager = new UserSoQuyManager(provider.Object);
        }

        [Fact]
        public async Task GanKhoaVaUrl_LuuQuaIdentity()
        {
            _identity.Setup(x => x.UpdateAsync(_user)).ReturnsAsync(IdentityResult.Success);

            await _manager.SetAvatarAsync(_user, "avatars/u/f.jpg", "/media/avatars/u/f.jpg");

            Assert.Equal("avatars/u/f.jpg", _user.AvatarStoredFileName);
            Assert.Equal("/media/avatars/u/f.jpg", _user.AvatarUrl);
            Assert.NotNull(_user.UpdatedAt);
            _identity.Verify(x => x.UpdateAsync(_user), Times.Once);
        }

        [Fact]
        public async Task IdentityLuuLoi_NemBusinessException()
        {
            _identity.Setup(x => x.UpdateAsync(_user)).ReturnsAsync(IdentityResult.Failed(new IdentityError { Description = "trùng" }));

            await Assert.ThrowsAsync<BusinessException>(() => _manager.SetAvatarAsync(_user, "avatars/u/f.jpg", "/media/avatars/u/f.jpg"));
        }
    }
}
