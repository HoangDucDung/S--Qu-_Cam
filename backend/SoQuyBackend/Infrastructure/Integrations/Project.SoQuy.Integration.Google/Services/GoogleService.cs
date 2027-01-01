using Project.SoQuy.Domain.Integrations.Google;
using Project.SoQuy.Domain.Models.Integrations.Google;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Integration.Google.Services
{
    internal sealed class GoogleService(ILazyloadProvider lazyloadProvider) : ServiceIntegrationBase<GoogleService>(lazyloadProvider), IGoogleService
    {
        private IGoogleConfig GoogleConfig => _lazyloadProvider.LazyGetRequiredService<IGoogleConfig>();

        public async Task<GoogleUserInfo?> GetGoogleUserInfoByTokenAsync(string token, CancellationToken cancellationToken = default)
        {
            var url = $"{GoogleConfig.Url}/oauth2/v3/tokeninfo?id_token={token}";

            var res = await BaseHttpClient.GetAsync<GoogleUserInfo>(url, cancellationToken: cancellationToken);
            return res;
        }
    }
}
