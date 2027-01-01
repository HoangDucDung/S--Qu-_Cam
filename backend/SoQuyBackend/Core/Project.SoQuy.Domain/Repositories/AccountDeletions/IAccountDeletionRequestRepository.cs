using Project.SoQuy.Domain.Entities.AccountDeletions;
using Project.SoQuy.Domain.Repositories.Base;

namespace Project.SoQuy.Domain.Repositories.AccountDeletions
{
    /// <summary>
    /// Bảng yêu cầu xóa tài khoản. Các hàm đổi trạng thái chạy NGAY bằng <c>UPDATE</c> có điều kiện trong transaction đang mở (nếu có), không cần
    /// <c>CommitAsync</c>: hủy và xóa hẳn có thể chạy cùng lúc, chỉ một bên được thắng.
    /// </summary>
    public interface IAccountDeletionRequestRepository : IRepositoryBase<AccountDeletionRequestEntity>
    {
        /// <summary>
        /// Yêu cầu đang chờ của tài khoản. Không theo dõi thay đổi
        /// </summary>
        /// <param name="userId">Tài khoản</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>null khi không có</returns>
        Task<AccountDeletionRequestEntity?> GetPendingAsync(Guid userId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Tài khoản có đang chờ xóa không. Tính năng khác cần biết việc này thì gọi hàm này, không tự truy vấn bảng
        /// </summary>
        /// <param name="userId">Tài khoản</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task<bool> HasPendingAsync(Guid userId, CancellationToken cancellationToken = default);
    }
}
