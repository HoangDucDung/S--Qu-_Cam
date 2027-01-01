using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Project.SoQuy.Cache.Constants;
using Project.SoQuy.Cache.Enums;
using Project.SoQuy.Cache.Extensions;
using Project.SoQuy.Cache.Options;
using Project.SoQuy.Cache.Providers;
using System.Runtime.CompilerServices;

[assembly: InternalsVisibleTo("Project.SoQuy.Cache.Tests")]
// Cho phép Moq (Castle DynamicProxy) tạo proxy cho các internal type khi mock trong test.
[assembly: InternalsVisibleTo("DynamicProxyGenAssembly2")]

namespace Project.SoQuy.Cache.Services
{
    /// <summary>
    /// Router cache (Strategy). Đọc <see cref="CacheType"/> của key từ cấu hình rồi định tuyến
    /// thao tác xuống đúng <see cref="ICacheProvider"/> qua một bảng map duy nhất — không rải
    /// if/switch trong từng method.
    /// </summary>
    internal sealed class CacheService : ICacheService
    {
        private readonly CacheKeyBuilder _keyBuilder;
        private readonly ILogger<CacheService> _logger;
        private readonly IReadOnlyDictionary<CacheType, ICacheProvider> _strategies;

        public CacheService(IOptions<CacheOption> options, 
            [FromKeyedServices(CacheProviderKeys.L1)] ICacheProvider memoryProvider, 
            [FromKeyedServices(CacheProviderKeys.L2)] ICacheProvider redisProvider, 
            [FromKeyedServices(CacheProviderKeys.Layered)] ICacheProvider layeredProvider,
            ILogger<CacheService> logger)
        {
            _keyBuilder = new CacheKeyBuilder(options.Value);
            _logger = logger;
            _strategies = new Dictionary<CacheType, ICacheProvider>
            {
                [CacheType.Memory] = memoryProvider,
                [CacheType.Redis] = redisProvider,
                [CacheType.Both] = layeredProvider,
            };

            _logger.LogDebug("CacheService initialized with {Count} strategies.", _strategies.Count);
        }

        public async Task<T?> GetAsync<T>(string key, object[]? args = null, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();

            var (fullKey, keyInfo) = _keyBuilder.Build(key, args);
            var provider = Resolve(keyInfo.CacheType);

            return await provider.GetAsync<T>(fullKey, cancellationToken);
        }

        public async Task SetAsync<T>(string key, T value, object[]? args = null, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();

            var (fullKey, keyInfo) = _keyBuilder.Build(key, args);
            var ttl = TimeSpan.FromSeconds(keyInfo.ExpiryTime);
            var provider = Resolve(keyInfo.CacheType);

            await provider.SetAsync(fullKey, value, ttl, cancellationToken);
        }

        public async Task RemoveAsync(string key, object[]? args = null, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();

            var (fullKey, keyInfo) = _keyBuilder.Build(key, args);
            var provider = Resolve(keyInfo.CacheType);

            await provider.RemoveAsync(fullKey, cancellationToken);
        }

        public async Task<bool> ExistsAsync(string key, object[]? args = null, CancellationToken cancellationToken = default)
        {
            cancellationToken.ThrowIfCancellationRequested();

            var (fullKey, keyInfo) = _keyBuilder.Build(key, args);
            var provider = Resolve(keyInfo.CacheType);

            return await provider.ExistsAsync(fullKey, cancellationToken);
        }

        /// <summary>
        /// Phân giải <see cref="ICacheProvider"/> theo <paramref name="type"/> — một điểm định tuyến duy nhất.
        /// Ném <see cref="ArgumentOutOfRangeException"/> nếu <see cref="CacheType"/> không hợp lệ (fail fast).
        /// </summary>
        private ICacheProvider Resolve(CacheType type) => _strategies.TryGetValue(type, out var provider) ? provider : throw new ArgumentOutOfRangeException(nameof(type), type, "Unsupported CacheType.");
    }
}
