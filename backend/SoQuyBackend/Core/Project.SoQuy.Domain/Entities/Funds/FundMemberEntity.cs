using Project.SoQuy.Domain.Entities.Base;

namespace Project.SoQuy.Domain.Entities.Funds
{
    /// <summary>
    /// Thành viên của một quỹ. <c>Id</c> là danh tính trong quỹ: nhật ký, giao dịch, khoản đóng đều trỏ tới đây, không trỏ tới tài
    /// khoản. <c>CreatedAt</c> là lúc vào quỹ. Không xóa cứng từng dòng.
    /// </summary>
    public class FundMemberEntity : BaseEntity
    {
        /// <summary>
        /// Quỹ
        /// </summary>
        public Guid FundId { get; set; }

        /// <summary>
        /// Tài khoản đang nối. Null = chỉ thêm bằng tên, hoặc đã xóa tài khoản (phân biệt bằng <see cref="AccountDeletedAt"/>)
        /// </summary>
        public Guid? UserId { get; set; }

        /// <summary>
        /// Tên lưu trong quỹ, chỉ dùng khi không nối tài khoản. Còn nối thì đọc họ tên trong hồ sơ
        /// </summary>
        public string DisplayName { get; set; } = string.Empty;

        /// <summary>
        /// Lúc tài khoản của thành viên bị xóa hẳn
        /// </summary>
        public DateTime? AccountDeletedAt { get; set; }
    }
}
