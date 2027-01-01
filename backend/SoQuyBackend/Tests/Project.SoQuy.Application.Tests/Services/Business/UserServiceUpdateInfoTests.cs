using AutoMapper;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Business;
using Project.SoQuy.Application.Services.Business;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Business
{
    /// <summary>
    /// PUT /User — màn Hồ sơ → "Thông tin chung": họ tên (một ô) + số điện thoại
    /// </summary>
    public class UserServiceUpdateInfoTests
    {
        private readonly Mock<IUserSoQuyManager> _users = new();
        private readonly UserService _service;

        public UserServiceUpdateInfoTests()
        {
            var provider = new Mock<ILazyloadProvider>();
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            var mapper = new MapperConfiguration(cfg => cfg.AddProfile<SoQuyAutoMapper>(), loggerFactory.Object).CreateMapper();

            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            provider.Setup(x => x.LazyGetRequiredService<IMapper>()).Returns(mapper);
            provider.Setup(x => x.LazyGetRequiredService<IUserSoQuyManager>()).Returns(_users.Object);
            _service = new UserService(provider.Object);
        }

        [Fact]
        public async Task UpdateUserInfo_SavesThroughManager_ReturnsUpdatedDto()
        {
            var user = new UserEntity { Id = Guid.NewGuid(), FullName = "Cũ", UserName = "an" };
            _users.Setup(x => x.FindByIdAsync(user.Id)).ReturnsAsync(user);
            _users.Setup(x => x.UpdateProfileAsync(user, "Nguyễn Văn An", "0912 345 678", It.IsAny<CancellationToken>()))
                .Callback<UserEntity, string, string?, CancellationToken>((u, name, _, _) =>
                {
                    u.FullName = name;
                    u.PhoneNumber = "0912345678";
                })
                .Returns(Task.CompletedTask);

            var dto = await _service.UpdateUserInfoAsync(user.Id, new UpdateUserInfoDto { FullName = "Nguyễn Văn An", PhoneNumber = "0912 345 678" });

            Assert.Equal("Nguyễn Văn An", dto.FullName);
            Assert.Equal("0912345678", dto.PhoneNumber);
        }

        [Fact]
        public async Task UpdateUserInfo_UserMissing_ThrowsAccountNotFound()
        {
            _users.Setup(x => x.FindByIdAsync(It.IsAny<Guid>())).ReturnsAsync((UserEntity?)null);

            var ex = await Assert.ThrowsAsync<AuthException>(() =>
                _service.UpdateUserInfoAsync(Guid.NewGuid(), new UpdateUserInfoDto { FullName = "An" }));

            Assert.Equal(ErrorCode.AccountNotFound, ex.ErrorCode);
            _users.Verify(x => x.UpdateProfileAsync(It.IsAny<UserEntity>(), It.IsAny<string>(), It.IsAny<string?>(), It.IsAny<CancellationToken>()), Times.Never);
        }
    }
}
