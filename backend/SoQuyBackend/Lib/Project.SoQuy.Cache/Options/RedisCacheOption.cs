namespace Project.SoQuy.Cache.Options
{
    /// <summary>
    /// Option redis cache.
    /// </summary>
    public class RedisCacheOption
    {
        /// <summary>
        /// Endpoint Redis, ví dụ <c>localhost:6379</c>.
        /// </summary>
        public string Url { get; set; } = string.Empty;

        /// <summary>
        /// Redis user (ACL). Để rỗng nếu không dùng.
        /// </summary>
        public string UserName { get; set; } = string.Empty;

        /// <summary>
        /// Redis password. Để rỗng nếu không dùng.
        /// </summary>
        public string Password { get; set; } = string.Empty;

        /// <summary>
        /// Bật SSL/TLS khi kết nối Redis. Mặc định <c>false</c>.
        /// </summary>
        public bool UseSsl { get; set; } = false;
    }
}
