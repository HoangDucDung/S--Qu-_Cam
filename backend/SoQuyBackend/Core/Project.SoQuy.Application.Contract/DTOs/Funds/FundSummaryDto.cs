using Project.SoQuy.Domain.Share.Enums.Funds;

namespace Project.SoQuy.Application.Contract.DTOs.Funds
{
    /// <summary>
    /// Một dòng trong danh sách quỹ của tôi
    /// </summary>
    public class FundSummaryDto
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
        /// Đường dẫn tương đối của ảnh quỹ. Null → app dùng biểu tượng của loại
        /// </summary>
        public string? ImageUrl { get; set; }

        /// <summary>
        /// Số dư, đơn vị đồng
        /// </summary>
        public decimal Balance { get; set; }

        /// <summary>
        /// Người gọi có phải chủ quỹ không
        /// </summary>
        public bool IsOwner { get; set; }
    }
}
