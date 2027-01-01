using System.IdentityModel.Tokens.Jwt;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using Project.SoQuy.Domain.Integrations.Apple;
using Project.SoQuy.Domain.Models.Integrations.Apple;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Extension;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Integration.Apple.Services
{
    internal sealed class AppleService(ILazyloadProvider lazyloadProvider) : ServiceIntegrationBase<AppleService>(lazyloadProvider), IAppleService
    {
        /// <summary>Giữ khoá công khai Apple trong bộ nhớ; khoá lạ (Apple xoay khoá) → tải lại ngay</summary>
        private static readonly SemaphoreSlim KeysLock = new(1, 1);
        private static IReadOnlyList<SecurityKey> _cachedKeys = [];
        private static DateTimeOffset _keysFetchedAt = DateTimeOffset.MinValue;

        private IAppleConfig AppleConfig => _lazyloadProvider.LazyGetRequiredService<IAppleConfig>();
        private IHttpClientFactory HttpClientFactory => _lazyloadProvider.LazyGetRequiredService<IHttpClientFactory>();
        private string Issuer => AppleConfig.Url.TrimEnd('/');

        public async Task<bool> RevokeAsync(string authorizationCode, string expectedSubject, CancellationToken cancellationToken)
        {
            var config = AppleConfig;
            var clientId = config.ClientIds.FirstOrDefault(); // Bundle ID iOS
            if (clientId.IsNullOrWhiteSpace() || config.TeamId.IsNullOrWhiteSpace()
                || config.KeyId.IsNullOrWhiteSpace() || config.PrivateKey.IsNullOrWhiteSpace()
                || expectedSubject.IsNullOrWhiteSpace() || authorizationCode.IsNullOrWhiteSpace())
                return false;

            using var key = ECDsa.Create();
            key.ImportFromPem(config.PrivateKey.Replace("\\n", "\n"));
            var securityKey = new ECDsaSecurityKey(key)
            {
                KeyId = config.KeyId,
                CryptoProviderFactory = new CryptoProviderFactory { CacheSignatureProviders = false }
            };
            var now = DateTime.UtcNow;
            var jwt = new JwtSecurityToken(config.TeamId, Issuer,
                [new System.Security.Claims.Claim("sub", clientId),
                 new System.Security.Claims.Claim("iat", EpochTime.GetIntDate(now).ToString(System.Globalization.CultureInfo.InvariantCulture),
                     System.Security.Claims.ClaimValueTypes.Integer64)],
                expires: now.Add(config.ClientSecretLifetime),
                signingCredentials: new SigningCredentials(securityKey, SecurityAlgorithms.EcdsaSha256));
            var secret = new JwtSecurityTokenHandler().WriteToken(jwt);

            using var client = HttpClientFactory.CreateClient(AppleFactory.RevocationClientName);
            using var exchange = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["client_id"] = clientId, ["client_secret"] = secret,
                ["code"] = authorizationCode, ["grant_type"] = "authorization_code"
            });
            using var response = await client.PostAsync(config.TokenUrl, exchange, cancellationToken);
            if (!response.IsSuccessStatusCode) return false;

            AppleTokenResponse? tokenResponse;
            try
            {
                tokenResponse = await response.Content.ReadFromJsonAsync<AppleTokenResponse>(cancellationToken);
            }
            catch (JsonException)
            {
                return false;
            }
            if (tokenResponse?.IdentityToken is not string identityToken
                || tokenResponse.RefreshToken is not string token || token.IsNullOrWhiteSpace()) return false;

            var identity = await ValidateIdentityTokenAsync(identityToken, null, cancellationToken);
            if (identity?.Sub != expectedSubject) return false;

            using var revoke = new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["client_id"] = clientId, ["client_secret"] = secret,
                ["token"] = token, ["token_type_hint"] = "refresh_token"
            });
            using var result = await client.PostAsync(config.RevokeUrl, revoke, cancellationToken);
            return result.IsSuccessStatusCode;
        }

        public async Task<AppleUserInfo?> ValidateIdentityTokenAsync(string identityToken, string? rawNonce, CancellationToken cancellationToken = default)
        {
            var handler = new JwtSecurityTokenHandler { MapInboundClaims = false };
            if (!handler.CanReadToken(identityToken))
            {
                Logger.LogWarning("Token Apple không đúng định dạng JWT");
                return null;
            }

            JwtSecurityToken unvalidated;
            try
            {
                unvalidated = handler.ReadJwtToken(identityToken);
            }
            catch (Exception ex) when (ex is SecurityTokenException or ArgumentException)
            {
                Logger.LogWarning("Không đọc được JWT Apple ({ErrorType})", ex.GetType().Name);
                return null;
            }

            var keys = await GetSigningKeysAsync(unvalidated.Header.Kid, cancellationToken);
            if (keys.Count == 0)
            {
                Logger.LogWarning("Không có khóa công khai để kiểm tra chữ ký Apple");
                return null;
            }

            var parameters = new TokenValidationParameters
            {
                ValidIssuer = Issuer,
                ValidAudiences = AppleConfig.ClientIds,
                ValidateAudience = true,
                ValidateIssuer = true,
                ValidateLifetime = true,
                RequireSignedTokens = true,
                IssuerSigningKeys = keys,
                ClockSkew = AppleConfig.ClockSkew,
            };

            JwtSecurityToken token;
            try
            {
                handler.ValidateToken(identityToken, parameters, out var validated);
                token = (JwtSecurityToken)validated;
            }
            catch (SecurityTokenInvalidAudienceException ex)
            {
                Logger.LogWarning("Token Apple sai ứng dụng ({ErrorType}), Expo Go = {IsExpoGo}",
                    ex.GetType().Name, unvalidated.Audiences.Contains("host.exp.Exponent", StringComparer.Ordinal));
                return null;
            }
            catch (Exception ex) when (ex is SecurityTokenException or ArgumentException)
            {
                Logger.LogWarning("Xác thực token Apple thất bại ({ErrorType})", ex.GetType().Name);
                return null;
            }

            if (!NonceMatches(token, rawNonce))
            {
                Logger.LogWarning("Nonce Apple không khớp, token có nonce = {HasTokenNonce}, yêu cầu có nonce = {HasRawNonce}",
                    Claim(token, "nonce").HasValue(), rawNonce.HasValue());
                return null;
            }

            var sub = token.Subject;
            if (sub.IsNullOrEmpty())
            {
                Logger.LogWarning("Token Apple thiếu định danh sub");
                return null;
            }

            return new AppleUserInfo
            {
                Sub = sub,
                Email = Claim(token, "email"),
                EmailVerified = IsTrue(Claim(token, "email_verified")),
                IsPrivateEmail = IsTrue(Claim(token, "is_private_email")),
            };
        }

        /// <summary>
        /// Token có nonce → app phải gửi nonce gốc và SHA-256 (hex thường) của nó phải khớp. Token không có nonce
        /// mà app lại gửi nonce → coi là sai (token không thuộc yêu cầu đăng nhập này).
        /// </summary>
        private static bool NonceMatches(JwtSecurityToken token, string? rawNonce)
        {
            var tokenNonce = Claim(token, "nonce");
            if (tokenNonce.IsNullOrEmpty())
                return rawNonce.IsNullOrEmpty();
            if (rawNonce.IsNullOrEmpty())
                return false;

            var hashed = Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(rawNonce)));
            return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(hashed), Encoding.UTF8.GetBytes(tokenNonce));
        }

        private static string? Claim(JwtSecurityToken token, string type) =>
            token.Claims.FirstOrDefault(c => c.Type == type)?.Value;

        /// <summary><c>email_verified</c> / <c>is_private_email</c> có lúc là chuỗi "true", có lúc là bool</summary>
        private static bool IsTrue(string? value) => string.Equals(value, "true", StringComparison.OrdinalIgnoreCase);

        private async Task<IReadOnlyList<SecurityKey>> GetSigningKeysAsync(string? kid, CancellationToken cancellationToken)
        {
            if (IsFresh() && HasKey(kid))
                return _cachedKeys;

            await KeysLock.WaitAsync(cancellationToken);
            try
            {
                if (IsFresh() && HasKey(kid))
                    return _cachedKeys;

                var set = await BaseHttpClient.GetAsync<AppleJsonWebKeySet>(AppleConfig.KeysUrl, cancellationToken: cancellationToken);
                var keys = (set?.Keys ?? [])
                    .Where(k => k.Kty == "RSA" && k.N.HasValue() && k.E.HasValue())
                    .Select(k => (SecurityKey)new JsonWebKey { Kty = k.Kty, Kid = k.Kid, Alg = k.Alg, Use = k.Use, N = k.N, E = k.E })
                    .ToList();

                if (keys.Count > 0)
                {
                    _cachedKeys = keys;
                    _keysFetchedAt = DateTimeOffset.UtcNow;
                }
                return _cachedKeys;
            }
            finally
            {
                KeysLock.Release();
            }
        }

        private bool IsFresh() => DateTimeOffset.UtcNow - _keysFetchedAt < AppleConfig.KeysLifetime;

        private static bool HasKey(string? kid) =>
            _cachedKeys.Count > 0 && (kid is null || _cachedKeys.Any(k => k.KeyId == kid));

        /// <summary>Chỉ dùng trong test — xoá cache khoá giữa các ca</summary>
        internal static void ResetKeyCacheForTests()
        {
            _cachedKeys = [];
            _keysFetchedAt = DateTimeOffset.MinValue;
        }
    }
}
