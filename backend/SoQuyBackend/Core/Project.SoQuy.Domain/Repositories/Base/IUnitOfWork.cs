namespace Project.SoQuy.Domain.Repositories.Base
{
    /// <summary>
    /// Interface định nghĩa Unit of Work để quản lý transaction và lưu thay đổi vào DB.
    /// </summary>
    public interface IUnitOfWork : IDisposable
    {
        /// <summary>
        /// Lưu tất cả thay đổi vào database
        /// </summary>
        Task<int> CommitAsync(CancellationToken cancellationToken = default);

        /// <summary>
        /// Bắt đầu một transaction mới
        /// </summary>
        Task BeginTransactionAsync(CancellationToken cancellationToken = default);

        /// <summary>
        /// Mở transaction với mức cô lập chỉ định (VD Serializable khi kiểm tra số dư rồi ghi giao dịch)
        /// </summary>
        Task BeginTransactionAsync(System.Data.IsolationLevel isolationLevel, CancellationToken cancellationToken = default);

        /// <summary>
        /// Xác nhận transaction và lưu lại
        /// </summary>
        Task CommitTransactionAsync(CancellationToken cancellationToken = default);

        /// <summary>
        /// Hủy bỏ (rollback) transaction
        /// </summary>
        Task RollbackTransactionAsync(CancellationToken cancellationToken = default);
    }
}
