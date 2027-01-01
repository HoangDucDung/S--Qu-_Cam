using Project.SoQuy.Cache.Options;

namespace Project.SoQuy.Cache.Extensions
{
    /// <summary>
    /// Build <c>fullKey</c> (đã áp <see cref="CacheOption.KeyPrefix"/> + <c>string.Format</c> theo args)
    /// và tra <see cref="CacheKey"/> (chứa <c>ExpiryTime</c>, <c>CacheType</c>) từ cấu hình.
    /// </summary>
    internal sealed class CacheKeyBuilder
    {
        private readonly CacheOption _option;

        internal CacheKeyBuilder(CacheOption option)
        {
            _option = option;
        }

        /// <summary>
        /// Build full key từ CacheKeys config + args.
        /// Throw <see cref="ArgumentNullException"/> nếu key null/rỗng,
        /// <see cref="InvalidOperationException"/> nếu key không có trong CacheKeys.
        /// </summary>
        internal (string FullKey, CacheKey KeyInfo) Build(string key, object[]? args = null)
        {
            if (string.IsNullOrWhiteSpace(key))
                throw new ArgumentNullException(nameof(key));

            var keyInfo = Resolve(key, args)
                ?? throw new InvalidOperationException($"Cache key '{key}' is not configured in CacheKeys.");

            var fullKey = string.IsNullOrEmpty(_option.KeyPrefix) ? keyInfo.KeyName : _option.KeyPrefix + keyInfo.KeyName;

            return (fullKey, keyInfo);
        }

        private CacheKey? Resolve(string key, object[]? args)
        {
            if (_option.CacheKeys.Count == 0) return null;
            if (!_option.CacheKeys.TryGetValue(key, out var keyInfo)) return null;
            if (args == null || args.Length == 0) return keyInfo;

            // Clone trước khi format — tránh mutate singleton config object.
            return new CacheKey
            {
                KeyName = string.Format(keyInfo.KeyName, args),
                ExpiryTime = keyInfo.ExpiryTime,
                CacheType = keyInfo.CacheType
            };
        }
    }
}
