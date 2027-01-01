
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;

namespace Project.SoQuy.Cache.Providers
{
    /// <summary>
    /// Strategy = Memory. Lưu trực tiếp object .NET vào <see cref="IMemoryCache"/> (không serialize).
    /// KHÔNG chạm tới Redis.
    /// </summary>
    internal sealed class MemoryCacheProvider(IMemoryCache memory, ILogger<MemoryCacheProvider> logger) : ICacheProvider
    {
        // logger giữ trong ctor để đồng nhất hợp đồng DI của các provider; Memory không
        // phát sinh lỗi hạ tầng cần log nên chỉ giữ tham chiếu, chưa ghi log.
        private readonly ILogger<MemoryCacheProvider> _logger = logger;

        public Task<T?> GetAsync<T>(string fullKey, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            return Task.FromResult(memory.TryGetValue(fullKey, out T? value) ? value : default);
        }

        public Task SetAsync<T>(string fullKey, T value, TimeSpan ttl, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            memory.Set(fullKey, value, new MemoryCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = ttl
            });

            _logger.LogTrace("Memory cache set for key {FullKey}.", fullKey);

            return Task.CompletedTask;
        }

        public Task RemoveAsync(string fullKey, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            memory.Remove(fullKey);

            return Task.CompletedTask;
        }

        public Task<bool> ExistsAsync(string fullKey, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            return Task.FromResult(memory.TryGetValue(fullKey, out _));
        }
    }
}
