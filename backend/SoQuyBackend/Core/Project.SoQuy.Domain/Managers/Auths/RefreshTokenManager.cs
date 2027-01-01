using Project.SoQuy.Domain.Entities.Auths;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Extension;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;
using System.Security.Cryptography;

namespace Project.SoQuy.Domain.Managers.Auths
{
    internal sealed class RefreshTokenManager(ILazyloadProvider lazyloadProvider) : ManagerBase<RefreshTokenManager>(lazyloadProvider), IRefreshTokenManager
    {
        private IRefreshTokenRepository RefreshTokenRepository
            => _lazyloadProvider.LazyGetRequiredService<IRefreshTokenRepository>();

        private IAuthConfig AuthConfig => _lazyloadProvider.LazyGetRequiredService<IAuthConfig>();

        public string GenerateToken()
        {
            var bytes = RandomNumberGenerator.GetBytes(64);
            return Convert.ToBase64String(bytes)
                .TrimEnd('=')
                .Replace('+', '-')
                .Replace('/', '_');
        }

        public async Task<RefreshTokenEntity> ConsumeAsync(string refreshToken, string? accessToken, CancellationToken cancellationToken = default)
        {
            var entity = await RefreshTokenRepository.GetByRefreshTokenAsync(refreshToken, cancellationToken)
                ?? throw new AuthException(ErrorCode.RefreshTokenRevoked, ErrorMessage.RefreshTokenRevoked);

            if (entity.ExpiresAt < GenerateExtentions.Now)
                throw new AuthException(ErrorCode.RefreshTokenExpired, ErrorMessage.RefreshTokenExpired);

            if (accessToken.IsNullOrEmpty() || accessToken != entity.AccessToken)
                throw new AuthException(ErrorCode.RefreshTokenAccessTokenMismatch, ErrorMessage.RefreshTokenAccessTokenMismatch);

            if (entity.IsRevoked)
            {
                await AllowRetryOrRevokeSessionAsync(entity, cancellationToken);
                return entity;
            }

            entity.IsRevoked = true;
            return entity;
        }

        /// <summary>
        /// Token cũ được gửi lại. Chỉ cho qua khi token thay thế còn nguyên (app chưa nhận được nó); mọi trường hợp khác là
        /// có hai bên cùng giữ token của phiên này → thu hồi phiên.
        /// </summary>
        private async Task AllowRetryOrRevokeSessionAsync(RefreshTokenEntity entity, CancellationToken cancellationToken)
        {
            if (entity.ReplacedByTokenId is Guid successorId)
            {
                var successor = await RefreshTokenRepository.GetByIdAsync(successorId, cancellationToken);
                if (successor is { IsRevoked: false })
                {
                    successor.IsRevoked = true;
                    return;
                }
            }

            await RefreshTokenRepository.RevokeBySessionIdAsync(entity.SessionId, cancellationToken);
            throw entity.ReplacedByTokenId is null
                ? new AuthException(ErrorCode.RefreshTokenRevoked, ErrorMessage.RefreshTokenRevoked)
                : new AuthException(ErrorCode.RefreshTokenReuseDetected, ErrorMessage.RefreshTokenReuseDetected);
        }

        public async Task CreateAsync(Guid userId, Guid sessionId, string refreshToken, string accessToken, string? deviceName,
            RefreshTokenEntity? replaced = null, CancellationToken cancellationToken = default)
        {
            var now = GenerateExtentions.Now;
            var entity = new RefreshTokenEntity
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                SessionId = sessionId,
                RefreshToken = refreshToken,
                AccessToken = accessToken,
                ExpiresAt = now.AddSeconds(AuthConfig.RefreshTokenTime),
                CreatedAt = now,
                IsRevoked = false,
                DeviceName = deviceName
            };

            await RefreshTokenRepository.AddAsync(entity, cancellationToken);
            if (replaced is not null) replaced.ReplacedByTokenId = entity.Id;
        }

        public async Task RevokeSessionAsync(string refreshToken, CancellationToken cancellationToken = default)
        {
            var entity = await RefreshTokenRepository.GetByRefreshTokenAsync(refreshToken, cancellationToken);
            if (entity == null) return; // idempotent

            await RefreshTokenRepository.RevokeBySessionIdAsync(entity.SessionId, cancellationToken);
        }
    }
}
