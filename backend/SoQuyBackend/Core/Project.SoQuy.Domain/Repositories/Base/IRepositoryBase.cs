namespace Project.SoQuy.Domain.Repositories.Base
{
    /// <summary>
    /// Interface cấu trúc các hàm CRUD cơ bản cho Repository Pattern
    /// </summary>
    /// <typeparam name="TEntity">Loại Entity, yêu cầu là một class</typeparam>
    public interface IRepositoryBase<TEntity> where TEntity : class
    {
        /// <summary>
        /// Lấy một bản ghi theo khóa chính (Id)
        /// </summary>
        /// <param name="id">Giá trị của khóa chính</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task<TEntity?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thêm mới một bản ghi vào database
        /// </summary>
        /// <param name="entity">Thực thể cần thêm</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task AddAsync(TEntity entity, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thêm mới nhiều bản ghi cùng lúc
        /// </summary>
        /// <param name="entities">Danh sách thực thể cần thêm</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task AddRangeAsync(IEnumerable<TEntity> entities, CancellationToken cancellationToken = default);

        /// <summary>
        /// Cập nhật thông tin một bản ghi
        /// </summary>
        /// <param name="entity">Thực thể mang dữ liệu mới</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task UpdateAsync(TEntity entity, CancellationToken cancellationToken = default);

        /// <summary>
        /// Cập nhật thông tin nhiều bản ghi cùng lúc
        /// </summary>
        /// <param name="entities">Danh sách thực thể mang dữ liệu mới</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task UpdateRangeAsync(IEnumerable<TEntity> entities, CancellationToken cancellationToken = default);

        /// <summary>
        /// Xóa một bản ghi khỏi database
        /// </summary>
        /// <param name="entity">Thực thể cần xóa</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task DeleteAsync(TEntity entity, CancellationToken cancellationToken = default);

        /// <summary>
        /// Xóa nhiều bản ghi cùng lúc
        /// </summary>
        /// <param name="entities">Danh sách thực thể cần xóa</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task DeleteRangeAsync(IEnumerable<TEntity> entities, CancellationToken cancellationToken = default);
    }
}
