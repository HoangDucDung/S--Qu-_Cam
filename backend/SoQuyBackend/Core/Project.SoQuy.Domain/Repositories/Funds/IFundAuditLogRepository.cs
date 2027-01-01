using Project.SoQuy.Domain.Entities.Funds;

namespace Project.SoQuy.Domain.Repositories.Funds
{
    /// <summary>
    /// Nhật ký quỹ. Cố ý chỉ có thêm: nhật ký không được sửa hoặc xóa
    /// </summary>
    public interface IFundAuditLogRepository
    {
        /// <summary>
        /// Thêm một dòng nhật ký. Chưa lưu — được ghi cùng lần commit với thay đổi của quỹ
        /// </summary>
        /// <param name="entity">Dòng nhật ký</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task AddAsync(FundAuditLogEntity entity, CancellationToken cancellationToken = default);
    }
}
