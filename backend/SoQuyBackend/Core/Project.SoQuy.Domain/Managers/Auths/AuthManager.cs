using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Extension;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;
using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using static Project.SoQuy.Domain.Share.Constants.Auths.PasswordResetConstants;

namespace Project.SoQuy.Domain.Managers.Auths
{
    internal sealed class AuthManager(ILazyloadProvider lazyloadProvider) : ManagerBase<AuthManager>(lazyloadProvider), IAuthManager
    {
        private IAuthConfig AuthConfig => _lazyloadProvider.LazyGetRequiredService<IAuthConfig>();

        private UserManager<UserEntity> UserManager => _lazyloadProvider.LazyGetRequiredService<UserManager<UserEntity>>();

        private SignInManager<UserEntity> SignInManager => _lazyloadProvider.LazyGetRequiredService<SignInManager<UserEntity>>();
        private IRefreshTokenManager RefreshTokenManager => _lazyloadProvider.LazyGetRequiredService<IRefreshTokenManager>();

        public async Task<InfoToken> GenerateJwtToken(UserEntity user)
        {
            // Mọi luồng cấp token (mật khẩu, Google, Apple, 2FA, làm mới, xác thực email) đi qua đây → tài khoản bị khoá dừng tại chỗ.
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
                new(JwtRegisteredClaimNames.Jti, GenerateExtentions.NewGuid.ToString())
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

        public async Task<string> GenerateTwoFactorTokenAsync(UserEntity user, string tokenProvider = "email")
        {
            if (user == null) throw new BusinessException(ErrorCode.ContentIsEmpty, $"Generate 2FA user: {ErrorMessage.ContentIsEmpty}");

            var token = await UserManager.GenerateTwoFactorTokenAsync(user, tokenProvider);

            return token;
        }

        public async Task VerifyTwoFactorTokenAsync(UserEntity user, string token, string tokenProvider = "email")
        {
            if (user == null) throw new BusinessException(ErrorCode.ContentIsEmpty, $"Verify 2FA user: {ErrorMessage.ContentIsEmpty}");
            
            var isValid = await UserManager.VerifyTwoFactorTokenAsync(user, tokenProvider, token);

            if (!isValid) throw new AuthException(ErrorCode.InvalidToken, ErrorMessage.InvalidToken);
        }

        public async Task ActiveAccountByEmailAsync(UserEntity user, string token, string provider = "email")
        {
            if (user == null) throw new BusinessException(ErrorCode.ContentIsEmpty, $"Active with user: {ErrorMessage.ContentIsEmpty}");

            await VerifyTwoFactorTokenAsync(user, provider, token); // Dùng khi verify OTP

            user.EmailConfirmed = true;
            await UserManager.UpdateAsync(user);
        }

        public async Task SetTwoFactorEnabledAsync(UserEntity user, bool enabled)
        {
            if (user == null) throw new BusinessException(ErrorCode.ContentIsEmpty, $"Set 2FA user: {ErrorMessage.ContentIsEmpty}");
            await UserManager.SetTwoFactorEnabledAsync(user, true);
        }

        public async Task<string> GeneratePasswordResetCodeAsync(UserEntity user)
        {
            // Mã mới → đếm lại số lần nhập sai
            await UserManager.RemoveAuthenticationTokenAsync(user, AttemptsLoginProvider, AttemptsTokenName);
            return await UserManager.GenerateUserTokenAsync(user, CodeProvider, CodePurpose);
        }

        public async Task VerifyPasswordResetCodeAsync(UserEntity user, string code)
        {
            if (await UserManager.VerifyUserTokenAsync(user, CodeProvider, CodePurpose, code.Trim()))
            {
                await UserManager.RemoveAuthenticationTokenAsync(user, AttemptsLoginProvider, AttemptsTokenName);
                return;
            }

            var stored = await UserManager.GetAuthenticationTokenAsync(user, AttemptsLoginProvider, AttemptsTokenName);
            var failed = (int.TryParse(stored, NumberStyles.Integer, CultureInfo.InvariantCulture, out var count) ? count : 0) + 1;
            if (failed >= MaxFailedAttempts)
            {
                // Mã TOTP gắn với security stamp → đổi stamp là mã đang hiệu lực hết dùng được, phải gửi mã mới
                await UserManager.UpdateSecurityStampAsync(user);
                await UserManager.RemoveAuthenticationTokenAsync(user, AttemptsLoginProvider, AttemptsTokenName);
                throw new BusinessException(ErrorCode.PasswordResetTooManyAttempts, ErrorMessage.PasswordResetTooManyAttempts);
            }

            await UserManager.SetAuthenticationTokenAsync(
                user, AttemptsLoginProvider, AttemptsTokenName, failed.ToString(CultureInfo.InvariantCulture));
            throw new BusinessException(ErrorCode.PasswordResetCodeInvalid, ErrorMessage.PasswordResetCodeInvalid);
        }

        public async Task<SignInResult> CheckPasswordSignInAsync(UserEntity user, string password, bool lockoutOnFailure)
        {
            var res = await SignInManager.CheckPasswordSignInAsync(user, password, lockoutOnFailure: false);

            // Tài khoản bị khoá: chỉ báo "đã bị khoá" khi mật khẩu đúng (người không biết mật khẩu vẫn nhận "sai thông tin").
            if (res.IsLockedOut && await UserManager.CheckPasswordAsync(user, password))
                throw new AuthException(ErrorCode.AccountSuspended, ErrorMessage.AccountSuspended);

            return res;
        }
    }
}
