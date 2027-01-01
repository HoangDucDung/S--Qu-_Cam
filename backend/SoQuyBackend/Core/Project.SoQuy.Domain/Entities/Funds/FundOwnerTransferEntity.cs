using Project.SoQuy.Domain.Entities.Base;

namespace Project.SoQuy.Domain.Entities.Funds
{
    /// <summary>
    /// Một lần chuyển quyền chủ quỹ, để báo cho chủ quỹ mới trong ứng dụng. Lịch sử cho cả nhóm nằm ở <see cref="FundAuditLogEntity"/>
    /// </summary>
    public class FundOwnerTransferEntity : BaseEntity
    {
        /// <summary>
        /// Quỹ
        /// </summary>
        public Guid FundId { get; set; }

        /// <summary>
        /// Chủ quỹ cũ (<see cref="FundMemberEntity"/>), không phải mã tài khoản
        /// </summary>
        public Guid FromMemberId { get; set; }

        /// <summary>
        /// Chủ quỹ mới (<see cref="FundMemberEntity"/>), không phải mã tài khoản
        /// </summary>
        public Guid ToMemberId { get; set; }

        /// <summary>
        /// Lúc chuyển, UTC
        /// </summary>
        public DateTime TransferredAt { get; set; }

        /// <summary>
        /// Lúc chủ quỹ mới đóng thông báo, null = chưa xem
        /// </summary>
        public DateTime? SeenAt { get; set; }
    }
}
