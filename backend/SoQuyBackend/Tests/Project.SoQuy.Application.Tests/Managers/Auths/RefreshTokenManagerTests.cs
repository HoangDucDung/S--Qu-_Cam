using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Domain.Entities.Auths;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Managers.Auths
{
    /// <summary>
    /// Xoay vòng refresh token theo phiên của từng máy, chịu được mất phản hồi, và đăng xuất một máy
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

        private RefreshTokenEntity Stored(string token, bool revoked = false, Guid? sessionId = null, Guid? replacedBy = null, DateTime? expiresAt = null)
        {
            var entity = new RefreshTokenEntity
            {
                Id = Guid.NewGuid(),
                UserId = Guid.NewGuid(),
                SessionId = sessionId ?? Guid.NewGuid(),
                RefreshToken = token,
                AccessToken = token + "-access",
                IsRevoked = revoked,
                ReplacedByTokenId = replacedBy,
                ExpiresAt = expiresAt ?? DateTime.UtcNow.AddYears(1),
            };
            _repository.Setup(x => x.GetByRefreshTokenAsync(token, It.IsAny<CancellationToken>())).ReturnsAsync(entity);
            _repository.Setup(x => x.GetByIdAsync(entity.Id, It.IsAny<CancellationToken>())).ReturnsAsync(entity);
            return entity;
        }

        private void VerifySessionRevoked(Guid sessionId, Times times) =>
            _repository.Verify(x => x.RevokeBySessionIdAsync(sessionId, It.IsAny<CancellationToken>()), times);

        private async Task<int> ConsumeErrorAsync(string token, string? accessToken) =>
            (await Assert.ThrowsAsync<AuthException>(() => _manager.ConsumeAsync(token, accessToken))).ErrorCode;

        [Theory]
        [InlineData(315360000)] // 10 năm
        [InlineData(3600)]      // 1 giờ
        public async Task TaoToken_HetHanSauDungSoGiayCauHinh_ThuocDungPhien(int seconds)
        {
            _authConfig.Setup(x => x.RefreshTokenTime).Returns(seconds);
            var sessionId = Guid.NewGuid();

            await _manager.CreateAsync(Guid.NewGuid(), sessionId, "refresh", "access", "iPhone");

            Assert.Equal(seconds, (_saved!.ExpiresAt - _saved.CreatedAt).TotalSeconds);
            Assert.Equal(sessionId, _saved.SessionId);
        }

        [Fact]
        public async Task LamMoi_TokenCuHetDung_TroToiTokenMoi()
        {
            var old = Stored("a");

            var consumed = await _manager.ConsumeAsync("a", "a-access");
            await _manager.CreateAsync(old.UserId, old.SessionId, "b", "b-access", null, consumed);

            Assert.Same(old, consumed);
            Assert.True(old.IsRevoked);
            Assert.Equal(_saved!.Id, old.ReplacedByTokenId);
            VerifySessionRevoked(old.SessionId, Times.Never());
        }

        [Fact]
        public async Task MatPhanHoi_GuiLaiTokenCu_TokenKeNhiemChuaDung_ChoLamMoi()
        {
            var session = Guid.NewGuid();
            var successor = Stored("b", sessionId: session);
            var old = Stored("a", revoked: true, sessionId: session, replacedBy: successor.Id);

            Assert.Same(old, await _manager.ConsumeAsync("a", "a-access"));

            Assert.True(successor.IsRevoked);
            VerifySessionRevoked(session, Times.Never());
        }

        [Fact]
        public async Task DungLaiTokenCu_KeNhiemDaDung_ThuHoiRiengPhienNay_1013()
        {
            var session = Guid.NewGuid();
            var successor = Stored("b", revoked: true, sessionId: session);
            Stored("a", revoked: true, sessionId: session, replacedBy: successor.Id);

            Assert.Equal(ErrorCode.RefreshTokenReuseDetected, await ConsumeErrorAsync("a", "a-access"));
            VerifySessionRevoked(session, Times.Once());
            _repository.Verify(x => x.RevokeBySessionIdAsync(It.Is<Guid>(id => id != session), It.IsAny<CancellationToken>()), Times.Never);
        }

        /// <summary>Token bị thu hồi vì bên khác gửi lại token trước nó → hai bên cùng giữ token của phiên, phiên phải dừng</summary>
        [Fact]
        public async Task TokenThuHoiKhongCoKeNhiem_ThuHoiPhien_1012()
        {
            var entity = Stored("b", revoked: true);

            Assert.Equal(ErrorCode.RefreshTokenRevoked, await ConsumeErrorAsync("b", "b-access"));
            VerifySessionRevoked(entity.SessionId, Times.Once());
        }

        [Fact]
        public async Task KhongTonTai_1012_HetHan_1011_SaiAccessToken_1015()
        {
            Stored("het-han", expiresAt: DateTime.UtcNow.AddMinutes(-1));
            var valid = Stored("a");

            Assert.Equal(ErrorCode.RefreshTokenRevoked, await ConsumeErrorAsync("la", "x"));
            Assert.Equal(ErrorCode.RefreshTokenExpired, await ConsumeErrorAsync("het-han", "het-han-access"));
            Assert.Equal(ErrorCode.RefreshTokenAccessTokenMismatch, await ConsumeErrorAsync("a", "sai"));
            Assert.Equal(ErrorCode.RefreshTokenAccessTokenMismatch, await ConsumeErrorAsync("a", null));
            Assert.False(valid.IsRevoked);
        }

        [Fact]
        public async Task DangXuat_ThuHoiCaPhien_ChiPhienDo()
        {
            var entity = Stored("a");

            await _manager.RevokeSessionAsync("a");

            VerifySessionRevoked(entity.SessionId, Times.Once());
            _repository.Verify(x => x.RevokeBySessionIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task DangXuat_TokenLa_KhongLoi()
        {
            await _manager.RevokeSessionAsync("la");

            _repository.Verify(x => x.RevokeBySessionIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        }
    }
}
