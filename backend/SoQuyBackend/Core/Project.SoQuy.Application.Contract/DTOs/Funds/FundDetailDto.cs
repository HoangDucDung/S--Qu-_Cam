using Project.SoQuy.Domain.Share.Enums.Funds;

namespace Project.SoQuy.Application.Contract.DTOs.Funds
{
    /// <summary>
    /// Chi tiết một quỹ, như người gọi được thấy
    /// </summary>
    public class FundDetailDto
    {
        public Guid Id { get; set; }

        /// <summary>
        /// Tên quỹ
        /// </summary>
        public string Name { get; set; } = string.Empty;

        /// <summary>
        /// Loại quỹ: 1 Du lịch, 2 Câu lạc bộ, 3 Gia đình, 4 Lớp, 5 Khác
        /// </summary>
        public FundType Type { get; set; }

        /// <summary>
        /// Tên loại tự đặt, chỉ có khi loại là 5. Null → app hiển thị "Khác"
        /// </summary>
        public string? CustomTypeName { get; set; }

        /// <summary>
        /// Mô tả, null khi trống
        /// </summary>
        public string? Description { get; set; }

        /// <summary>
        /// Đường dẫn tương đối của ảnh quỹ. Null → app dùng biểu tượng của loại
        /// </summary>
        public string? ImageUrl { get; set; }

        /// <summary>
        /// Khoản thành viên ghi có cần chủ quỹ duyệt không
        /// </summary>
        public bool RequiresApproval { get; set; }

        /// <summary>
        /// Số dư, đơn vị đồng
        /// </summary>
        public decimal Balance { get; set; }

        /// <summary>
        /// Tổng thu đã có hiệu lực, đơn vị đồng. Luôn là 0 cho tới khi có tính năng ghi thu chi
        /// </summary>
        public decimal TotalIncome { get; set; }

        /// <summary>
        /// Tổng chi đã có hiệu lực, đơn vị đồng. Luôn là 0 cho tới khi có tính năng ghi thu chi
        /// </summary>
        public decimal TotalExpense { get; set; }

        /// <summary>
        /// Số người trong quỹ, gồm chủ quỹ và người chỉ thêm bằng tên. Người đã xóa tài khoản không tính
        /// </summary>
        public int MemberCount { get; set; }

        /// <summary>
        /// Họ tên hiện tại của chủ quỹ, cũng là người giữ tiền
        /// </summary>
        public string OwnerName { get; set; } = string.Empty;

        /// <summary>
        /// Người gọi có phải chủ quỹ không
        /// </summary>
        public bool IsOwner { get; set; }

        /// <summary>
        /// Quỹ đã từng có giao dịch nên khóa cả loại và tên loại tự đặt
        /// </summary>
        public bool IsTypeLocked { get; set; }

        /// <summary>
        /// 0 xóa được, 1 đã có giao dịch, 2 còn người khác đang có tài khoản trong quỹ. Chỉ nói về trạng thái quỹ, quyền xem ở <see cref="IsOwner"/>
        /// </summary>
        public FundDeleteBlockReason DeleteBlockReason { get; set; }

        /// <summary>
        /// Lúc tạo quỹ, UTC
        /// </summary>
        public DateTime CreatedAt { get; set; }
    }
}
