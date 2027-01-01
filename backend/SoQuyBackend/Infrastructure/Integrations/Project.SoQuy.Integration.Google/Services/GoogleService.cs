using System.IdentityModel.Tokens.Jwt;
using Microsoft.Extensions.Logging;
using Project.SoQuy.Domain.Integrations.Google;
using Project.SoQuy.Domain.Models.Integrations;
using Project.SoQuy.Domain.Models.Integrations.Google;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Extension;
using Project.SoQuy.Integration.IdentityTokens;
using Project.SoQuy.Integration.OAuth;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Integration.Google.Services
{
    internal sealed class GoogleService(ILazyloadProvider lazyloadProvider) : ServiceIntegrationBase<GoogleService>(lazyloadProvider), IGoogleService
    {
        private const string Provider = "Google";

        private IGoogleConfig GoogleConfig => _lazyloadProvider.LazyGetRequiredService<IGoogleConfig>();
        private IIdentityTokenValidator TokenValidator => _lazyloadProvider.LazyGetRequiredService<IIdentityTokenValidator>();
        private IHttpClientFactory HttpClientFactory => _lazyloadProvider.LazyGetRequiredService<IHttpClientFactory>();

        public async Task<GoogleUserInfo?> ValidateIdTokenAsync(string idToken, CancellationToken cancellationToken = default)
        {
            var token = await ValidateAsync(idToken, GoogleConfig.ClientIds, cancellationToken);
            if (token is null) return null;

            return new GoogleUserInfo
            {
                Sub = token.Subject,
                Email = token.ClaimValue("email"),
                EmailVerified = token.ClaimIsTrue("email_verified"),
                Name = token.ClaimValue("name"),
            };
        }

        public async Task<ProviderGrant?> ExchangeCodeAsync(string code, string redirectUri, CancellationToken cancellationToken = default)
        {
            var config = GoogleConfig;
            var clientId = config.ClientIds.FirstOrDefault();
            if (clientId.IsNullOrWhiteSpace() || config.ClientSecret.IsNullOrWhiteSpace())
            {
                Logger.LogError("Thiếu GoogleConfig:ClientIds hoặc GoogleConfig:ClientSecret, không đổi được mã");
                throw OAuthEndpoint.Unavailable();
            }

            using var client = HttpClientFactory.CreateClient(GoogleFactory.TokenClientName);
            var response = await OAuthEndpoint.ExchangeAsync<GoogleTokenResponse>(client, config.TokenUrl, new Dictionary<string, string>
            {
                ["client_id"] = clientId,
                ["client_secret"] = config.ClientSecret,
                ["code"] = code,
                ["grant_type"] = "authorization_code",
                ["redirect_uri"] = redirectUri,
            }, Provider, Logger, cancellationToken);
            if (response?.IdToken is not string idToken) return null;

            var token = await ValidateAsync(idToken, [clientId], cancellationToken);
            return token is null ? null : new ProviderGrant(token.Subject, clientId, response.RefreshToken.IsNullOrWhiteSpace() ? null : response.RefreshToken);
        }

        public async Task RevokeTokenAsync(string token, CancellationToken cancellationToken = default)
        {
            using var client = HttpClientFactory.CreateClient(GoogleFactory.TokenClientName);
            await OAuthEndpoint.RevokeAsync(client, GoogleConfig.RevokeUrl, new Dictionary<string, string> { ["token"] = token },
                Provider, Logger, cancellationToken);
        }

        private Task<JwtSecurityToken?> ValidateAsync(string idToken, string[] audiences, CancellationToken cancellationToken)
        {
            var config = GoogleConfig;
            var rules = new IdentityTokenRules(Provider, config.KeysUrl, config.Issuers, audiences, config.KeysLifetime, config.ClockSkew);
            return TokenValidator.ValidateAsync(idToken, rules, cancellationToken);
        }
    }
}
