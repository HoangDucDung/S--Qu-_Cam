using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Domain.Entities.Auths;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Application.Tests.Managers.Auths
{
    /// <summary>
    /// Thời hạn refresh token lấy từ <c>AuthConfig:RefreshTokenTime</c>, tính bằng GIÂY (không còn cố định 30 ngày trong code)
    /// </summary>
    public class RefreshTokenManagerTests
    {
        private readonly Mock<IRefreshTokenRepository> _repository = new();
        private readonly Mock<IAuthConfig> _authConfig = new();
        private readonly RefreshTokenManager _manager;
        private RefreshTokenEntity? _saved;

        public RefreshTokenManagerTests()
        {
            _repository.Setup(x => x.AddAsync(It.IsAny<RefreshTokenEntity>(), It.IsAny<CancellationToken>()))
                .Callback<RefreshTokenEntity, CancellationToken>((entity, _) => _saved = entity)
                .Returns(Task.CompletedTask);

            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<IRefreshTokenRepository>()).Returns(_repository.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAuthConfig>()).Returns(_authConfig.Object);
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            _manager = new RefreshTokenManager(provider.Object);
        }

        [Theory]
        [InlineData(2592000)] // 30 ngày
        [InlineData(3600)]    // 1 giờ
        public async Task TaoToken_HetHanSauDungSoGiayCauHinh(int seconds)
        {
            _authConfig.Setup(x => x.RefreshTokenTime).Returns(seconds);

            await _manager.CreateAsync(Guid.NewGuid(), "refresh", "access", "iPhone");

            Assert.NotNull(_saved);
            var lifetime = _saved!.ExpiresAt - _saved.CreatedAt;
            Assert.InRange(lifetime.TotalSeconds, seconds - 1, seconds + 1);
        }
    }
}
