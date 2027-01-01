using AutoMapper;
using Microsoft.Extensions.Logging;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Application
{
    /// <summary>
    /// Lớp Base cho tất cả các Service trong Application layer
    /// </summary>
    public abstract class SoQuyServiceBase<T>(ILazyloadProvider lazyloadProvider)
    {
        protected readonly ILazyloadProvider _lazyloadProvider = lazyloadProvider;
        protected IMapper Mapper => _lazyloadProvider.LazyGetRequiredService<IMapper>();
        protected ILogger Logger => _lazyloadProvider.LazyGetRequiredService<ILoggerFactory>().CreateLogger(typeof(T));
    }
}
