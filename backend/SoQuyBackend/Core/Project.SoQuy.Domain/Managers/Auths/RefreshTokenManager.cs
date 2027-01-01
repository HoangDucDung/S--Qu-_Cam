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

        public async Task<RefreshTokenEntity> ValidateAndRevokeAsync(string refreshToken, string? accessToken, CancellationToken cancellationToken = default)
        {
            var entity = await RefreshTokenRepository.GetByRefreshTokenAsync(refreshToken, cancellationToken)
                ?? throw new AuthException(ErrorCode.RefreshTokenRevoked, ErrorMessage.RefreshTokenRevoked);

            if (entity.ExpiresAt < GenerateExtentions.Now)
                throw new AuthException(ErrorCode.RefreshTokenExpired, ErrorMessage.RefreshTokenExpired);

            if (entity.IsRevoked)
            {
                // Reuse attack: thu hồi toàn bộ token của user rồi throw
                await RefreshTokenRepository.RevokeAllByUserIdAsync(entity.UserId, cancellationToken);
                throw new AuthException(ErrorCode.RefreshTokenReuseDetected, ErrorMessage.RefreshTokenReuseDetected);
            }

            if (accessToken.IsNullOrEmpty() || accessToken != entity.AccessToken)
                throw new AuthException(ErrorCode.RefreshTokenAccessTokenMismatch, ErrorMessage.RefreshTokenAccessTokenMismatch);

            entity.IsRevoked = true;
            return entity;
        }

        public async Task CreateAsync(Guid userId, string refreshToken, string accessToken, string? deviceName, CancellationToken cancellationToken = default)
        {
            var entity = new RefreshTokenEntity
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                RefreshToken = refreshToken,
                AccessToken = accessToken,
                ExpiresAt = GenerateExtentions.Now.AddSeconds(AuthConfig.RefreshTokenTime),
                CreatedAt = GenerateExtentions.Now,
                IsRevoked = false,
                DeviceName = deviceName
            };

            await RefreshTokenRepository.AddAsync(entity, cancellationToken);
        }

        public async Task RevokeAsync(string refreshToken, CancellationToken cancellationToken = default)
        {
            var entity = await RefreshTokenRepository.GetByRefreshTokenAsync(refreshToken, cancellationToken);
            if (entity == null) return; // idempotent

            entity.IsRevoked = true;
        }

        public Task RevokeAllAsync(Guid userId, CancellationToken cancellationToken = default)
            => RefreshTokenRepository.RevokeAllByUserIdAsync(userId, cancellationToken);

    }
}
