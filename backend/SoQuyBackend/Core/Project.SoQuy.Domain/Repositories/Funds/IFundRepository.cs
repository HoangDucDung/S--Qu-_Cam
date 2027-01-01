using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Repositories.Base;

namespace Project.SoQuy.Domain.Repositories.Funds
{
    /// <summary>
    /// Bảng quỹ. Mọi truy vấn đều bỏ qua quỹ đã xóa mềm
    /// </summary>
    public interface IFundRepository : IRepositoryBase<FundEntity>
    {
        /// <summary>
        /// Lấy quỹ và KHÓA dòng đó tới khi transaction kết thúc (<c>SELECT … FOR UPDATE</c>); người đến sau phải chờ. Có theo dõi thay đổi.
        /// Phải là câu đọc ĐẦU TIÊN trong transaction đang mở, nếu không điều kiện sẽ bị kiểm trên dữ liệu cũ.
        /// Cần khóa nhiều quỹ → khóa theo <c>Id</c> tăng dần.
        /// </summary>
        /// <param name="fundId">Quỹ cần khóa</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>null khi không có quỹ hoặc quỹ đã xóa</returns>
        Task<FundEntity?> GetForUpdateAsync(Guid fundId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Lấy quỹ, không khóa và không theo dõi thay đổi — để kiểm quyền sớm TRƯỚC khi mở transaction
        /// </summary>
        /// <param name="fundId">Quỹ</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>null khi không có quỹ hoặc quỹ đã xóa</returns>
        Task<FundEntity?> GetAsync(Guid fundId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Lấy quỹ kèm tên chủ quỹ và số người, chỉ khi người gọi là thành viên đang có tài khoản. Một truy vấn, không theo dõi thay đổi
        /// </summary>
        /// <param name="fundId">Quỹ</param>
        /// <param name="userId">Người gọi</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>null khi không có quỹ, quỹ đã xóa hoặc người gọi không phải thành viên</returns>
        Task<FundOverview?> GetOverviewAsync(Guid fundId, Guid userId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Mọi quỹ mà tài khoản đang tham gia, mới tham gia trước. Một truy vấn, không theo dõi thay đổi
        /// </summary>
        /// <param name="userId">Người gọi</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task<IReadOnlyList<FundEntity>> GetByUserAsync(Guid userId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Tìm quỹ đã tạo bằng mã yêu cầu, chỉ trong quỹ chưa xóa của chính người gọi. Không theo dõi thay đổi
        /// </summary>
        /// <param name="requestId">Mã yêu cầu app gửi khi tạo quỹ</param>
        /// <param name="ownerUserId">Người gọi</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>null khi mã thuộc quỹ đã xóa hoặc của người khác</returns>
        Task<FundEntity?> GetByCreateRequestAsync(Guid requestId, Guid ownerUserId, CancellationToken cancellationToken = default);
    }
}
