using System.Net;
using AutoMapper;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Business;
using Project.SoQuy.Application.Services.Business;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;
using Project.SoQuy.Libs.Validation;

namespace Project.SoQuy.Application.Tests.Services.Business
{
    /// <summary>
    /// PUT /User/legal-acceptance — đồng ý văn bản pháp lý phiên bản hiện hành
    /// </summary>
    public class UserServiceLegalTests
    {
        private readonly Mock<IUserSoQuyManager> _users = new();
        private readonly UserService _service;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), UserName = "an", FullName = "An" };

        public UserServiceLegalTests()
        {
            var provider = new Mock<ILazyloadProvider>();
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            var mapper = new MapperConfiguration(cfg => cfg.AddProfile<SoQuyAutoMapper>(), loggerFactory.Object).CreateMapper();

            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            provider.Setup(x => x.LazyGetRequiredService<IMapper>()).Returns(mapper);
            provider.Setup(x => x.LazyGetRequiredService<IUserSoQuyManager>()).Returns(_users.Object);
            _service = new UserService(provider.Object);

            _users.Setup(x => x.FindByIdAsync(_user.Id)).ReturnsAsync(_user);
            _users.Setup(x => x.AcceptLegalAsync(_user, LegalConstants.CurrentVersion, It.IsAny<CancellationToken>()))
                .Callback<UserEntity, string, CancellationToken>((u, v, _) => u.LegalAcceptedVersion = v)
                .Returns(Task.CompletedTask);
        }

        [Fact]
        public async Task DungPhienBan_LuuQuaManager_TraHoSoDaDongY()
        {
            var dto = await _service.AcceptLegalAsync(_user.Id, new LegalAcceptanceDto { Version = LegalConstants.CurrentVersion });

            _users.Verify(x => x.AcceptLegalAsync(_user, LegalConstants.CurrentVersion, It.IsAny<CancellationToken>()), Times.Once);
            Assert.Equal(LegalConstants.CurrentVersion, dto.LegalAcceptedVersion);
            Assert.Equal(LegalConstants.CurrentVersion, dto.LegalVersion);
        }

        [Fact]
        public async Task GoiLaiKhiDaDongY_VanThanhCong()
        {
            _user.LegalAcceptedVersion = LegalConstants.CurrentVersion;

            var dto = await _service.AcceptLegalAsync(_user.Id, new LegalAcceptanceDto { Version = LegalConstants.CurrentVersion });

            Assert.Equal(LegalConstants.CurrentVersion, dto.LegalAcceptedVersion);
            _users.Verify(x => x.AcceptLegalAsync(_user, LegalConstants.CurrentVersion, It.IsAny<CancellationToken>()), Times.Once);
        }

        [Theory]
        [InlineData("2025-01-01")]
        [InlineData("")]
        public async Task SaiPhienBan_Nem3131Va409_KhongLuu(string version)
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(
                () => _service.AcceptLegalAsync(_user.Id, new LegalAcceptanceDto { Version = version }));

            Assert.Equal(ErrorCode.LegalVersionOutdated, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.Conflict, ex.StatusCode);
            _users.Verify(x => x.AcceptLegalAsync(It.IsAny<UserEntity>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
            _users.Verify(x => x.FindByIdAsync(It.IsAny<Guid>()), Times.Never);
        }

        [Fact]
        public async Task TaiKhoanKhongCon_Nem1003()
        {
            var ex = await Assert.ThrowsAsync<AuthException>(
                () => _service.AcceptLegalAsync(Guid.NewGuid(), new LegalAcceptanceDto { Version = LegalConstants.CurrentVersion }));

            Assert.Equal(ErrorCode.AccountNotFound, ex.ErrorCode);
        }

        [Fact]
        public void Dto_PhienBanQuaDai_Ma108_Thieu_Ma107()
        {
            Assert.StartsWith("108|", DtoValidator.FirstError(new LegalAcceptanceDto { Version = new string('9', LegalConstants.VersionMaxLength + 1) }));
            Assert.StartsWith("107|", DtoValidator.FirstError(new LegalAcceptanceDto { Version = "" }));
        }
    }
}
