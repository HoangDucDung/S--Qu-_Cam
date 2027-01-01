using Project.SoQuy.Domain.Entities.AccountDeletions;
using Project.SoQuy.Domain.Repositories.Base;

namespace Project.SoQuy.Domain.Repositories.AccountDeletions
{
    /// <summary>
    /// Bảng các lần xác nhận danh tính để xóa tài khoản, cũng là nơi giữ token ngắt quyền
    /// </summary>
    public interface IAccountDeletionVerificationRepository : IRepositoryBase<AccountDeletionVerificationEntity>
    {
        /// <summary>
        /// Xóa cứng mọi lần xác nhận (cùng token ngắt quyền) của một yêu cầu. Chạy ngay, không cần <c>CommitAsync</c>; gọi lại không lỗi
        /// </summary>
        /// <param name="requestId">Yêu cầu xóa</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task DeleteByRequestAsync(Guid requestId, CancellationToken cancellationToken = default);
    }
}
