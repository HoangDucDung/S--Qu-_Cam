using Project.SoQuy.Domain.Integrations.Google;
using Project.SoQuy.Domain.Models.Integrations.Google;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Integration.IdentityTokens;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Integration.Google.Services
{
    internal sealed class GoogleService(ILazyloadProvider lazyloadProvider) : ServiceIntegrationBase<GoogleService>(lazyloadProvider), IGoogleService
    {
        private IGoogleConfig GoogleConfig => _lazyloadProvider.LazyGetRequiredService<IGoogleConfig>();
        private IIdentityTokenValidator TokenValidator => _lazyloadProvider.LazyGetRequiredService<IIdentityTokenValidator>();

        public async Task<GoogleUserInfo?> ValidateIdTokenAsync(string idToken, CancellationToken cancellationToken = default)
        {
            var config = GoogleConfig;
            var rules = new IdentityTokenRules("Google", config.KeysUrl, config.Issuers, config.ClientIds, config.KeysLifetime, config.ClockSkew);
            var token = await TokenValidator.ValidateAsync(idToken, rules, cancellationToken);
            if (token is null) return null;

            return new GoogleUserInfo
            {
                Sub = token.Subject,
                Email = token.ClaimValue("email"),
                EmailVerified = token.ClaimIsTrue("email_verified"),
                Name = token.ClaimValue("name"),
            };
        }
    }
}
