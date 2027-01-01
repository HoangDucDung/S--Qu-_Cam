using Project.SoQuy.Domain.Share.Enums.Funds;

namespace Project.SoQuy.Domain.Models.Funds
{
    /// <summary>
    /// Thông tin quỹ người dùng nhập khi tạo hoặc sửa, chưa chuẩn hóa
    /// </summary>
    public class FundInfo
    {
        /// <summary>
        /// Tên quỹ
        /// </summary>
        public string Name { get; set; } = string.Empty;

        /// <summary>
        /// Loại quỹ
        /// </summary>
        public FundType Type { get; set; }

        /// <summary>
        /// Tên loại tự đặt, chỉ có nghĩa khi loại là <see cref="FundType.Other"/>
        /// </summary>
        public string? CustomTypeName { get; set; }

        /// <summary>
        /// Mô tả
        /// </summary>
        public string? Description { get; set; }

        /// <summary>
        /// Khoản thành viên ghi có cần chủ quỹ duyệt không
        /// </summary>
        public bool RequiresApproval { get; set; } = true;
    }
}
