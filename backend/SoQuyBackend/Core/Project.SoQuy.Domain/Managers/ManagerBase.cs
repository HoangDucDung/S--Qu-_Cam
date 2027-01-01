
using Microsoft.Extensions.Logging;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Domain.Managers
{
    public class ManagerBase<T>(ILazyloadProvider lazyloadProvider) where T : class
    {
        protected ILazyloadProvider _lazyloadProvider = lazyloadProvider;
        protected ILogger Logger => _lazyloadProvider.LazyGetRequiredService<ILoggerFactory>().CreateLogger(typeof(T));
    }
}
