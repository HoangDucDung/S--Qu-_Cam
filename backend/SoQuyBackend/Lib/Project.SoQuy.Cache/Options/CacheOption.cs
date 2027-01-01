namespace Project.SoQuy.Cache.Options
{
    /// <summary>
    /// Cấu hình tổng cho cache.
    /// </summary>
    public class CacheOption
    {
        /// <summary>
        /// Prefix được prepend vào mọi key trước khi gửi xuống Redis.
        /// Null hoặc rỗng ⇒ key truyền vào chính là key thực.
        /// </summary>
        public string? KeyPrefix { get; set; }

        /// <summary>
        /// Option cache redis.
        /// </summary>
        public RedisCacheOption? RedisCacheOption { get; set; }

        /// <summary>
        /// Cấu hình keys cache
        /// </summary>
        public Dictionary<string, CacheKey> CacheKeys { get; set; } = [];
    }
}
