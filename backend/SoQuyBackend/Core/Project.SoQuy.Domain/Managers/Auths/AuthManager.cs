using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Extension;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace Project.SoQuy.Domain.Managers.Auths
{
    internal sealed class AuthManager(ILazyloadProvider lazyloadProvider) : ManagerBase<AuthManager>(lazyloadProvider), IAuthManager
    {
        private IAuthConfig AuthConfig => _lazyloadProvider.LazyGetRequiredService<IAuthConfig>();

        private UserManager<UserEntity> UserManager => _lazyloadProvider.LazyGetRequiredService<UserManager<UserEntity>>();

        private IRefreshTokenManager RefreshTokenManager => _lazyloadProvider.LazyGetRequiredService<IRefreshTokenManager>();

        public async Task<InfoToken> GenerateJwtToken(UserEntity user, Guid sessionId)
        {
            // Mọi luồng cấp token (Google, Apple, làm mới) đi qua đây → tài khoản bị khoá dừng tại chỗ.
            if (await UserManager.IsLockedOutAsync(user))
                throw new AuthException(ErrorCode.AccountSuspended, ErrorMessage.AccountSuspended);

            var roles = await UserManager.GetRolesAsync(user);

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(AuthConfig.SecretKey));
            var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
            var expiration = GenerateExtentions.Now.AddSeconds(AuthConfig.ExpiresTime);

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new(ClaimTypes.Email, user.Email ?? string.Empty),
                new(ClaimTypes.Role, string.Join(",", roles)),
                new(ClaimTypes.Name, user.FullName ?? string.Empty),
                new(JwtRegisteredClaimNames.Jti, GenerateExtentions.NewGuid.ToString()),
                new(JwtRegisteredClaimNames.Sid, sessionId.ToString())
            };

            var token = new JwtSecurityToken(
                issuer: AuthConfig.Issuer,
                audience: AuthConfig.Audience,
                claims: claims,
                expires: expiration,
                signingCredentials: credentials
            );

            return new InfoToken
            {
                AccessToken = new JwtSecurityTokenHandler().WriteToken(token),
                RefreshToken = RefreshTokenManager.GenerateToken(),
                UserId = user.Id,
                FullName = user.FullName ?? string.Empty,
                Email = user.Email ?? string.Empty,
                Roles = [.. roles],
            };
        }
    }
}
