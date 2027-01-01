using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Project.SoQuy.Cache.Constants;

namespace Project.SoQuy.Cache.Providers
{
    /// <summary>
    /// Strategy = Both. Composite 2 tầng: L1 = Memory (nhanh), L2 = Redis (phân tán).
    /// Inject 2 <see cref="ICacheProvider"/> qua keyed-DI để tách ghép và test độc lập
    /// (tránh phụ thuộc concrete sealed provider — Moq không mock được sealed).
    /// </summary>
    internal sealed class LayeredCacheProvider([FromKeyedServices(CacheProviderKeys.L1)] ICacheProvider l1, [FromKeyedServices(CacheProviderKeys.L2)] ICacheProvider l2, ILogger<LayeredCacheProvider> logger) : ICacheProvider
    {
        /// <summary>
        /// TTL mặc định khi backfill L1 từ L2. Hợp đồng <see cref="ICacheProvider.GetAsync{T}"/>
        /// không mang theo <c>ttl</c> nên Layered không biết ExpiryTime riêng của key khi đọc.
        /// Lệch nhẹ R4 (đã được chấp nhận trong Feature doc — mục 4). Mặc định 1 ngày.
        /// </summary>
        private static readonly TimeSpan _l1BackfillTtl = TimeSpan.FromSeconds(86400);

        public async Task<T?> GetAsync<T>(string fullKey, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            // L1 hit → trả ngay, KHÔNG chạm L2.
            var l1Value = await l1.GetAsync<T>(fullKey, ct);
            if (l1Value is not null)
                return l1Value;

            // L1 miss → thử L2.
            var l2Value = await l2.GetAsync<T>(fullKey, ct);
            if (l2Value is null)
                return default;

            // L2 hit → backfill L1 rồi trả về.
            await l1.SetAsync(fullKey, l2Value, _l1BackfillTtl, ct);
            return l2Value;
        }

        public async Task SetAsync<T>(string fullKey, T value, TimeSpan ttl, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            // Ghi cả hai tầng cùng TTL (R8). L2 (Redis) đã graceful nội bộ nên lỗi hạ tầng
            // không nổi lên; bọc thêm try/catch phòng lỗi bất ngờ để L1 luôn được ghi.
            try
            {
                await l2.SetAsync(fullKey, value, ttl, ct);
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "L2 set failed for key {FullKey}; continuing with L1.", fullKey);
            }

            await l1.SetAsync(fullKey, value, ttl, ct);
        }

        public async Task RemoveAsync(string fullKey, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            // Xóa cả hai tầng (R8).
            try
            {
                await l2.RemoveAsync(fullKey, ct);
            }
            catch (OperationCanceledException)
            {
                throw;
            }
            catch (Exception ex)
            {
                logger.LogWarning(ex, "L2 remove failed for key {FullKey}; continuing with L1.", fullKey);
            }

            await l1.RemoveAsync(fullKey, ct);
        }

        public async Task<bool> ExistsAsync(string fullKey, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();

            // L1 OR L2 (short-circuit: L1 true ⇒ không hỏi L2).
            return await l1.ExistsAsync(fullKey, ct) || await l2.ExistsAsync(fullKey, ct);
        }
    }
}
