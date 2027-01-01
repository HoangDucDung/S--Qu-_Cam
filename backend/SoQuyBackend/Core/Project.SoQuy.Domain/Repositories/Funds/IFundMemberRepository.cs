using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Repositories.Base;

namespace Project.SoQuy.Domain.Repositories.Funds
{
    /// <summary>
    /// Bảng thành viên quỹ
    /// </summary>
    public interface IFundMemberRepository : IRepositoryBase<FundMemberEntity>
    {
        /// <summary>
        /// Dòng thành viên của một tài khoản trong quỹ. Không theo dõi thay đổi, nên gọi lại sau khi khóa quỹ là đọc dữ liệu mới
        /// </summary>
        /// <param name="fundId">Quỹ</param>
        /// <param name="userId">Tài khoản cần kiểm</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>null khi tài khoản không phải thành viên</returns>
        Task<FundMemberEntity?> GetByUserAsync(Guid fundId, Guid userId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Quỹ có thành viên nào khác chủ quỹ đang nối tài khoản không. Người chỉ thêm bằng tên và người đã xóa tài khoản không tính
        /// </summary>
        /// <param name="fundId">Quỹ</param>
        /// <param name="ownerUserId">Chủ quỹ</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task<bool> HasOtherAccountsAsync(Guid fundId, Guid ownerUserId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Mọi thành viên của quỹ, CÓ theo dõi thay đổi để sửa rồi lưu
        /// </summary>
        /// <param name="fundId">Quỹ</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task<IReadOnlyList<FundMemberEntity>> GetByFundAsync(Guid fundId, CancellationToken cancellationToken = default);
    }
}
