using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Logging;
using System.Text.Json;

namespace Project.SoQuy.Cache.Providers
{
    /// <summary>
    /// Strategy = Redis. Lưu dữ liệu đã serialize bằng <see cref="System.Text.Json"/> xuống
    /// <see cref="IDistributedCache"/>. Graceful degradation với lỗi hạ tầng Redis: log warning
    /// rồi trả giá trị an toàn (miss/no-op). <see cref="OperationCanceledException"/> luôn được rethrow.
    /// </summary>
    internal sealed class RedisCacheProvider(IDistributedCache redis, ILogger<RedisCacheProvider> logger) : ICacheProvider
    {
        public async Task<T?> GetAsync<T>(string fullKey, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            string? json;
            try
            {
                json = await redis.GetStringAsync(fullKey, ct);
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Redis GET failed for key {FullKey}. Treating as cache miss.", fullKey);
                return default;
            }

            if (json is null)
                return default;

            try
            {
                return JsonSerializer.Deserialize<T>(json);
            }
            catch (JsonException ex)
            {
                logger.LogWarning(ex, "Corrupt JSON in Redis for key {FullKey}. Treating as cache miss.", fullKey);
                return default;
            }
        }

        public async Task SetAsync<T>(string fullKey, T value, TimeSpan ttl, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            var json = JsonSerializer.Serialize(value);
            var options = new DistributedCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = ttl
            };

            try
            {
                await redis.SetStringAsync(fullKey, json, options, ct);
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Redis SET failed for key {FullKey}. Skipping (no-op).", fullKey);
            }
        }

        public async Task RemoveAsync(string fullKey, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            try
            {
                await redis.RemoveAsync(fullKey, ct);
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Redis REMOVE failed for key {FullKey}. Skipping (no-op).", fullKey);
            }
        }

        public async Task<bool> ExistsAsync(string fullKey, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            try
            {
                return await redis.GetStringAsync(fullKey, ct) is not null;
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "Redis EXISTS check failed for key {FullKey}. Returning false.", fullKey);
                return false;
            }
        }
    }
}
