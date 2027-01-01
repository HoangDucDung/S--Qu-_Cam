using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Domain.Models.Commons;
using Microsoft.Extensions.Logging;
using Project.SoQuy.Domain.Share.Constants.Auths;

namespace SoQuy.Controller.Base.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/[controller]")]
    public class SoQuyBaseController<T>(ILazyloadProvider lazyloadProvider) : ControllerBase
    {
        protected ILazyloadProvider _lazyloadProvider = lazyloadProvider;
        protected ILogger Logger => _lazyloadProvider.LazyGetRequiredService<ILoggerFactory>().CreateLogger(typeof(T));

        protected UserContext UserContext => _lazyloadProvider.LazyGetRequiredService<UserContext>();
    }
}
