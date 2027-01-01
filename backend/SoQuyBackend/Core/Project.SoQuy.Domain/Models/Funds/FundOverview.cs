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
    }
}
