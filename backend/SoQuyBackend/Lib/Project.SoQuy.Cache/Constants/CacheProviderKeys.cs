using Project.SoQuy.Cache.Providers;

namespace Project.SoQuy.Cache.Constants
{
    /// <summary>
    /// Khóa keyed-DI cho từng <see cref="ICacheProvider"/>. Dùng để phân biệt
    /// L1 (Memory) và L2 (Redis) khi inject vào <see cref="LayeredCacheProvider"/>
    /// cũng như khi <see cref="Services.CacheService"/> build bảng định tuyến.
    /// </summary>
    internal static class CacheProviderKeys
    {
        /// <summary>
        /// Tầng 1 — in-process Memory (<see cref="MemoryCacheProvider"/>).
        /// </summary>
        internal const string L1 = "cache:L1";

        /// <summary>
        /// Tầng 2 — Redis phân tán (<see cref="RedisCacheProvider"/>).
        /// </summary>
        internal const string L2 = "cache:L2";

        /// <summary>
        /// Composite 2 tầng (<see cref="LayeredCacheProvider"/>).
        /// </summary>
        internal const string Layered = "cache:layered";
    }
}
