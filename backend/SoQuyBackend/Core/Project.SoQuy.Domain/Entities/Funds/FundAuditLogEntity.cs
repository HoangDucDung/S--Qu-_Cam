using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;

namespace Project.SoQuy.Domain.Entities.Funds
{
    /// <summary>
    /// Một dòng nhật ký quỹ: chỉ thêm, không sửa, không xóa từng dòng. Không kế thừa <c>BaseEntity</c> vì cần khóa tăng dần để xếp
    /// đúng thứ tự khi hai dòng cùng thời điểm.
    /// </summary>
    public class FundAuditLogEntity
    {
        /// <summary>
        /// Khóa tự tăng, cũng là thứ tự ghi
        /// </summary>
        public long Id { get; set; }

        /// <summary>
        /// Quỹ
        /// </summary>
        public Guid FundId { get; set; }

        /// <summary>
        /// Thành viên đã làm việc này (<see cref="FundMemberEntity"/>), không phải mã tài khoản
        /// </summary>
        public Guid ActorMemberId { get; set; }

        /// <summary>
        /// Việc đã làm
        /// </summary>
        public FundAuditAction Action { get; set; }

        /// <summary>
        /// Các trường thật sự đổi trong lần lưu đó
        /// </summary>
        public List<FundChange> Changes { get; set; } = [];

        /// <summary>
        /// Thời điểm, UTC
        /// </summary>
        public DateTime CreatedAt { get; set; }
    }
}
