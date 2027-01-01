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
using Project.SoQuy.Integration.IdentityTokens;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Integration.Apple.Services
{
    internal sealed class AppleService(ILazyloadProvider lazyloadProvider) : ServiceIntegrationBase<AppleService>(lazyloadProvider), IAppleService
    {
        private IAppleConfig AppleConfig => _lazyloadProvider.LazyGetRequiredService<IAppleConfig>();
        private IIdentityTokenValidator TokenValidator => _lazyloadProvider.LazyGetRequiredService<IIdentityTokenValidator>();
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
            var config = AppleConfig;
            var rules = new IdentityTokenRules("Apple", config.KeysUrl, [Issuer], config.ClientIds, config.KeysLifetime, config.ClockSkew);
            var token = await TokenValidator.ValidateAsync(identityToken, rules, cancellationToken);
            if (token is null) return null;

            if (!NonceMatches(token, rawNonce))
            {
                Logger.LogWarning("Nonce Apple không khớp, token có nonce = {HasTokenNonce}, yêu cầu có nonce = {HasRawNonce}",
                    token.ClaimValue("nonce").HasValue(), rawNonce.HasValue());
                return null;
            }

            return new AppleUserInfo
            {
                Sub = token.Subject,
                Email = token.ClaimValue("email"),
                EmailVerified = token.ClaimIsTrue("email_verified"),
                IsPrivateEmail = token.ClaimIsTrue("is_private_email"),
            };
        }

        /// <summary>
        /// Token có nonce → app phải gửi nonce gốc và SHA-256 (hex thường) của nó phải khớp. Token không có nonce
        /// mà app lại gửi nonce → coi là sai (token không thuộc yêu cầu đăng nhập này).
        /// </summary>
        private static bool NonceMatches(JwtSecurityToken token, string? rawNonce)
        {
            var tokenNonce = token.ClaimValue("nonce");
            if (tokenNonce.IsNullOrEmpty())
                return rawNonce.IsNullOrEmpty();
            if (rawNonce.IsNullOrEmpty())
                return false;

            var hashed = Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(rawNonce)));
            return CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(hashed), Encoding.UTF8.GetBytes(tokenNonce));
        }
    }
}
