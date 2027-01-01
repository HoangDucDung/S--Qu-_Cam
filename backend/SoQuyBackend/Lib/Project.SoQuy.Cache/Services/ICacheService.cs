namespace Project.SoQuy.Cache.Services
{
    /// <summary>
    /// Bộ nhớ đệm theo khoá khai báo trong cấu hình (chèn tham số <c>args</c> vào khoá); mỗi khoá đi xuống Memory / Redis / cả hai lớp theo CacheType
    /// </summary>
    public interface ICacheService
    {
        /// <summary>
        /// Lấy giá trị theo key. Trả về <c>default</c> nếu key không tồn tại.
        /// </summary>
        /// <typeparam name="T"></typeparam>
        /// <param name="key"></param>
        /// <param name="args"></param>
        /// <param name="cancellationToken"></param>
        /// <returns></returns>
        Task<T?> GetAsync<T>(string key, object[]? args = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Ghi giá trị vào cache kèm TTL tùy chọn.
        /// </summary>
        /// <typeparam name="T"></typeparam>
        /// <param name="key"></param>
        /// <param name="value"></param>
        /// <param name="args"></param>
        /// <param name="cancellationToken"></param>
        /// <returns></returns>
        Task SetAsync<T>(string key, T value, object[]? args = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Xóa key khỏi cache.
        /// </summary>
        /// <param name="key"></param>
        /// <param name="args"></param>
        /// <param name="cancellationToken"></param>
        /// <returns></returns>
        Task RemoveAsync(string key, object[]? args = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Kiểm tra key có tồn tại trong cache không.
        /// </summary>
        /// <param name="key"></param>
        /// <param name="args"></param>
        /// <param name="cancellationToken"></param>
        /// <returns></returns>
        Task<bool> ExistsAsync(string key, object[]? args = null, CancellationToken cancellationToken = default);
    }
}
