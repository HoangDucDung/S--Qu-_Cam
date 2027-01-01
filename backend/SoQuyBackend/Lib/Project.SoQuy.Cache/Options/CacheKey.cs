using Project.SoQuy.Cache.Enums;

namespace Project.SoQuy.Cache.Options
{
    public class CacheKey
    {
        public string KeyName { get; set; } = string.Empty;

        /// <summary>
        /// Thời gian hết hạn
        /// Default: 1 ngày
        /// </summary>
        public int ExpiryTime { get; set; } = 86400;

        /// <summary>
        /// Loại cache muốn lưu
        /// </summary>
        public CacheType CacheType { get; set; } = CacheType.Redis;
    }
}
