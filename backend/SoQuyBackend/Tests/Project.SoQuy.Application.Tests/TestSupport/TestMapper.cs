using AutoMapper;
using Microsoft.Extensions.Logging.Abstractions;

namespace Project.SoQuy.Application.Tests.TestSupport
{
    /// <summary>
    /// IMapper THẬT dựng từ <see cref="SoQuyAutoMapper"/> — test service dùng cấu hình map giống lúc chạy
    /// (không mock IMapper, để test bắt được map sai / thiếu)
    /// </summary>
    internal static class TestMapper
    {
        public static MapperConfiguration Configuration { get; } =
            new(cfg => cfg.AddProfile<SoQuyAutoMapper>(), NullLoggerFactory.Instance);

        public static IMapper Instance { get; } = Configuration.CreateMapper();
    }
}
