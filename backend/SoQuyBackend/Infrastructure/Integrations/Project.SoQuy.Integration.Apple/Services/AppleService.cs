using System.IdentityModel.Tokens.Jwt;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using Project.SoQuy.Domain.Integrations.Apple;
using Project.SoQuy.Domain.Models.Integrations;
using Project.SoQuy.Domain.Models.Integrations.Apple;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Extension;
using Project.SoQuy.Integration.IdentityTokens;
using Project.SoQuy.Integration.OAuth;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Integration.Apple.Services
{
    internal sealed class AppleService(ILazyloadProvider lazyloadProvider) : ServiceIntegrationBase<AppleService>(lazyloadProvider), IAppleService
    {
        private const string Provider = "Apple";

        private IAppleConfig AppleConfig => _lazyloadProvider.LazyGetRequiredService<IAppleConfig>();
        private IIdentityTokenValidator TokenValidator => _lazyloadProvider.LazyGetRequiredService<IIdentityTokenValidator>();
        private IHttpClientFactory HttpClientFactory => _lazyloadProvider.LazyGetRequiredService<IHttpClientFactory>();
        private string Issuer => AppleConfig.Url.TrimEnd('/');

        public async Task<bool> RevokeAsync(string authorizationCode, string expectedSubject, CancellationToken cancellationToken)
        {
            var config = AppleConfig;
            var clientId = config.ClientIds.FirstOrDefault(); // Bundle ID iOS
            if (clientId.IsNullOrWhiteSpace() || !HasSigningKey(config)
                || expectedSubject.IsNullOrWhiteSpace() || authorizationCode.IsNullOrWhiteSpace())
                return false;

            var secret = CreateClientSecret(config, clientId);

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

        public async Task<ProviderGrant?> ExchangeCodeAsync(
            string code, string clientId, string? redirectUri, string? rawNonce, CancellationToken cancellationToken = default)
        {
            var form = CreateClientForm(clientId);
            form["code"] = code;
            form["grant_type"] = "authorization_code";
            if (redirectUri.HasValue()) form["redirect_uri"] = redirectUri;

            using var client = HttpClientFactory.CreateClient(AppleFactory.RevocationClientName);
            var response = await OAuthEndpoint.ExchangeAsync<AppleTokenResponse>(client, AppleConfig.TokenUrl, form, Provider, Logger, cancellationToken);
            if (response?.IdentityToken is not string identityToken) return null;

            var token = await ValidateAsync(identityToken, [clientId], rawNonce, cancellationToken);
            return token is null ? null : new ProviderGrant(token.Subject, clientId, response.RefreshToken.IsNullOrWhiteSpace() ? null : response.RefreshToken);
        }

        public async Task RevokeTokenAsync(string token, string clientId, CancellationToken cancellationToken = default)
        {
            var form = CreateClientForm(clientId);
            form["token"] = token;
            form["token_type_hint"] = "refresh_token";

            using var client = HttpClientFactory.CreateClient(AppleFactory.RevocationClientName);
            await OAuthEndpoint.RevokeAsync(client, AppleConfig.RevokeUrl, form, Provider, Logger, cancellationToken);
        }

        /// <summary>Phần xác thực ứng dụng của mọi lời gọi. Thiếu hoặc sai khóa riêng → 503 / 1025</summary>
        private Dictionary<string, string> CreateClientForm(string clientId)
        {
            var config = AppleConfig;
            if (clientId.IsNullOrWhiteSpace() || !HasSigningKey(config))
            {
                Logger.LogError("Thiếu AppleConfig:ClientIds, TeamId, KeyId hoặc PrivateKey, không gọi được Apple");
                throw OAuthEndpoint.Unavailable();
            }

            try
            {
                return new Dictionary<string, string> { ["client_id"] = clientId, ["client_secret"] = CreateClientSecret(config, clientId) };
            }
            catch (Exception ex) when (ex is ArgumentException or CryptographicException)
            {
                Logger.LogError("AppleConfig:PrivateKey không đọc được ({ErrorType})", ex.GetType().Name);
                throw OAuthEndpoint.Unavailable();
            }
        }

        private static bool HasSigningKey(IAppleConfig config) =>
            !config.TeamId.IsNullOrWhiteSpace() && !config.KeyId.IsNullOrWhiteSpace() && !config.PrivateKey.IsNullOrWhiteSpace();

        /// <summary>Ký client secret ngắn hạn (JWT ES256) cho <paramref name="clientId"/></summary>
        private string CreateClientSecret(IAppleConfig config, string clientId)
        {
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
            return new JwtSecurityTokenHandler().WriteToken(jwt);
        }

        public async Task<AppleUserInfo?> ValidateIdentityTokenAsync(string identityToken, string? rawNonce, CancellationToken cancellationToken = default)
        {
            var token = await ValidateAsync(identityToken, AppleConfig.ClientIds, rawNonce, cancellationToken);
            if (token is null) return null;

            return new AppleUserInfo
            {
                Sub = token.Subject,
                Email = token.ClaimValue("email"),
                EmailVerified = token.ClaimIsTrue("email_verified"),
                IsPrivateEmail = token.ClaimIsTrue("is_private_email"),
            };
        }

        private async Task<JwtSecurityToken?> ValidateAsync(string identityToken, string[] audiences, string? rawNonce, CancellationToken cancellationToken)
        {
            var config = AppleConfig;
            var rules = new IdentityTokenRules(Provider, config.KeysUrl, [Issuer], audiences, config.KeysLifetime, config.ClockSkew);
            var token = await TokenValidator.ValidateAsync(identityToken, rules, cancellationToken);
            if (token is null || NonceMatches(token, rawNonce)) return token;

            Logger.LogWarning("Nonce Apple không khớp, token có nonce = {HasTokenNonce}, yêu cầu có nonce = {HasRawNonce}",
                token.ClaimValue("nonce").HasValue(), rawNonce.HasValue());
            return null;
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
