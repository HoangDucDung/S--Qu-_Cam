using Project.SoQuy.Domain.Entities.Funds;

namespace Project.SoQuy.Domain.Models.Funds
{
    /// <summary>
    /// Quỹ kèm dữ liệu từ bảng khác, chỉ để đọc
    /// </summary>
    public class FundOverview
    {
        /// <summary>
        /// Quỹ
        /// </summary>
        public FundEntity Fund { get; set; } = null!;

        /// <summary>
        /// Họ tên hiện tại của chủ quỹ, đọc từ hồ sơ
        /// </summary>
        public string OwnerName { get; set; } = string.Empty;

        /// <summary>
        /// Số người trong quỹ: gồm chủ quỹ và người chỉ thêm bằng tên, không tính người đã xóa tài khoản
        /// </summary>
        public int MemberCount { get; set; }

        /// <summary>
        /// Tổng thu đã có hiệu lực, đơn vị đồng. Chưa có bảng giao dịch nên luôn là 0; tính năng thu chi sẽ điền
        /// </summary>
        public decimal TotalIncome { get; set; }

        /// <summary>
        /// Tổng chi đã có hiệu lực, đơn vị đồng. Chưa có bảng giao dịch nên luôn là 0; tính năng thu chi sẽ điền
        /// </summary>
        public decimal TotalExpense { get; set; }
    }
}
