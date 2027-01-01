namespace Project.SoQuy.Cache.Providers
{
    /// <summary>
    /// Hợp đồng đồng nhất cho mọi chiến lược lưu trữ cache (Memory / Redis / Layered).
    /// Provider nhận <c>fullKey</c> đã build và <c>ttl</c> đã tính sẵn ở tầng
    /// <see cref="Services.ICacheService"/>; provider KHÔNG tự build key hay đọc cấu hình.
    /// </summary>
    internal interface ICacheProvider
    {
        /// <summary>
        /// Lấy giá trị theo <paramref name="fullKey"/>. Trả <c>default</c> nếu miss.
        /// </summary>
        Task<T?> GetAsync<T>(string fullKey, CancellationToken ct = default);

        /// <summary>
        /// Ghi <paramref name="value"/> vào cache với thời gian sống <paramref name="ttl"/>.
        /// </summary>
        Task SetAsync<T>(string fullKey, T value, TimeSpan ttl, CancellationToken ct = default);

        /// <summary>
        /// Xóa <paramref name="fullKey"/> khỏi cache (idempotent).
        /// </summary>
        Task RemoveAsync(string fullKey, CancellationToken ct = default);

        /// <summary>
        /// Kiểm tra <paramref name="fullKey"/> có tồn tại trong cache không.
        /// </summary>
        Task<bool> ExistsAsync(string fullKey, CancellationToken ct = default);
    }
}
