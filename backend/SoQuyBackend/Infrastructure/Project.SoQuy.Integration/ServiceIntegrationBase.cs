using Microsoft.Extensions.Logging;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Http.Clients;

namespace Project.SoQuy.Integration
{
    public class ServiceIntegrationBase<T>(ILazyloadProvider lazyloadProvider) where T : class
    {
        protected readonly ILazyloadProvider _lazyloadProvider = lazyloadProvider;
        protected ILogger Logger => _lazyloadProvider.LazyGetRequiredService<ILoggerFactory>().CreateLogger(typeof(T));

        protected IBaseHttpClient BaseHttpClient => _lazyloadProvider.LazyGetRequiredService<IBaseHttpClient>();
    }
}
