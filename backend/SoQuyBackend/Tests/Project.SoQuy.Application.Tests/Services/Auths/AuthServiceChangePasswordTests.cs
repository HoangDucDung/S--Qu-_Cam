using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Services.Auths;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;
using Xunit;

namespace Project.SoQuy.Application.Tests.Services.Auths
{
    /// <summary>Đổi mật khẩu — POST /auth/change-password</summary>
    public class AuthServiceChangePasswordTests
    {
        private readonly Mock<IUserSoQuyManager> _users = new();
        private readonly AuthService _service;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), Email = "an@example.com" };

        public AuthServiceChangePasswordTests()
        {
            var provider = new Mock<ILazyloadProvider>();
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            provider.Setup(x => x.LazyGetRequiredService<IUserSoQuyManager>()).Returns(_users.Object);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            provider.Setup(x => x.LazyGetRequiredService<IHttpContextAccessor>()).Returns(Mock.Of<IHttpContextAccessor>());

            _users.Setup(x => x.FindByIdAsync(_user.Id)).ReturnsAsync(_user);
            _users.Setup(x => x.SetPasswordAsync(_user, It.IsAny<string?>(), It.IsAny<string>())).ReturnsAsync(new List<string>());
            _service = new AuthService(provider.Object);
        }

        private static async Task<int> CodeOf(Func<Task> act)
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(act);
            return ex.ErrorCode;
        }

        [Fact]
        public async Task DaCoMatKhau_DungMatKhauCu_DoiThanhCong()
        {
            _users.Setup(x => x.HasPasswordAsync(_user)).ReturnsAsync(true);
            _users.Setup(x => x.CheckPasswordAsync(_user, "Cu12345")).ReturnsAsync(true);

            await _service.ChangePasswordAsync(_user.Id, new ChangePasswordDto { CurrentPassword = "Cu12345", NewPassword = "Moi12345" });

            _users.Verify(x => x.SetPasswordAsync(_user, "Cu12345", "Moi12345"), Times.Once);
        }

        [Fact]
        public async Task SaiMatKhauCu_Nem1018_Khong401()
        {
            _users.Setup(x => x.HasPasswordAsync(_user)).ReturnsAsync(true);
            _users.Setup(x => x.CheckPasswordAsync(_user, "Sai12345")).ReturnsAsync(false);

            var code = await CodeOf(() => _service.ChangePasswordAsync(_user.Id, new ChangePasswordDto { CurrentPassword = "Sai12345", NewPassword = "Moi12345" }));

            Assert.Equal(ErrorCode.CurrentPasswordIncorrect, code);
            _users.Verify(x => x.SetPasswordAsync(It.IsAny<UserEntity>(), It.IsAny<string?>(), It.IsAny<string>()), Times.Never);
        }

        [Fact]
        public async Task ThieuMatKhauCu_Nem1018()
        {
            _users.Setup(x => x.HasPasswordAsync(_user)).ReturnsAsync(true);

            Assert.Equal(ErrorCode.CurrentPasswordIncorrect,
                await CodeOf(() => _service.ChangePasswordAsync(_user.Id, new ChangePasswordDto { NewPassword = "Moi12345" })));
        }

        [Theory]
        [InlineData("Ab1")]
        [InlineData("abcdef1")]
        [InlineData("ABCDEF1")]
        [InlineData("Abcdefg")]
        public async Task MatKhauMoiYeu_Nem1010(string weak)
        {
            _users.Setup(x => x.HasPasswordAsync(_user)).ReturnsAsync(true);
            _users.Setup(x => x.CheckPasswordAsync(_user, "Cu12345")).ReturnsAsync(true);

            Assert.Equal(ErrorCode.InvalidPassword,
                await CodeOf(() => _service.ChangePasswordAsync(_user.Id, new ChangePasswordDto { CurrentPassword = "Cu12345", NewPassword = weak })));
        }

        [Fact]
        public async Task MatKhauMoiTrungCu_Nem1010()
        {
            _users.Setup(x => x.HasPasswordAsync(_user)).ReturnsAsync(true);
            _users.Setup(x => x.CheckPasswordAsync(_user, "Cu12345")).ReturnsAsync(true);

            Assert.Equal(ErrorCode.InvalidPassword,
                await CodeOf(() => _service.ChangePasswordAsync(_user.Id, new ChangePasswordDto { CurrentPassword = "Cu12345", NewPassword = "Cu12345" })));
        }

        [Fact]
        public async Task TaiKhoanGoogleChuaCoMatKhau_DatLanDau_KhongCanMatKhauCu()
        {
            _users.Setup(x => x.HasPasswordAsync(_user)).ReturnsAsync(false);

            await _service.ChangePasswordAsync(_user.Id, new ChangePasswordDto { NewPassword = "Moi12345" });

            _users.Verify(x => x.SetPasswordAsync(_user, null, "Moi12345"), Times.Once);
            _users.Verify(x => x.CheckPasswordAsync(It.IsAny<UserEntity>(), It.IsAny<string>()), Times.Never);
        }
    }
}
