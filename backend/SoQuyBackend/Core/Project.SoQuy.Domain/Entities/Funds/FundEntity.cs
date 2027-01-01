using Project.SoQuy.Domain.Entities.Base;
using Project.SoQuy.Domain.Share.Enums.Funds;

namespace Project.SoQuy.Domain.Entities.Funds
{
    /// <summary>
    /// Quỹ. <c>CreatedBy</c> / <c>UpdatedBy</c> luôn để null: ai làm gì nằm ở <see cref="FundAuditLogEntity"/>, không để sót mã tài
    /// khoản sau khi người đó xóa tài khoản.
    /// </summary>
    public class FundEntity : BaseEntity
    {
        /// <summary>
        /// Tên quỹ, trùng tên là hợp lệ
        /// </summary>
        public string Name { get; set; } = string.Empty;

        /// <summary>
        /// Loại quỹ. Khóa từ giao dịch đầu tiên
        /// </summary>
        public FundType Type { get; set; }

        /// <summary>
        /// Tên loại tự đặt, chỉ có khi <see cref="Type"/> là <see cref="FundType.Other"/>. Null = app hiển thị "Khác"
        /// </summary>
        public string? CustomTypeName { get; set; }

        /// <summary>
        /// Mô tả, null khi trống
        /// </summary>
        public string? Description { get; set; }

        /// <summary>
        /// Khóa tệp ảnh <c>funds/&lt;fundId&gt;/&lt;tệp&gt;</c>. Null = app dùng biểu tượng của loại
        /// </summary>
        public string? ImageStoredFileName { get; set; }

        /// <summary>
        /// Khoản thành viên ghi có cần chủ quỹ duyệt không
        /// </summary>
        public bool RequiresApproval { get; set; } = true;

        /// <summary>
        /// Tài khoản của chủ quỹ, đồng thời là người giữ tiền. Mỗi quỹ luôn có đúng một chủ
        /// </summary>
        public Guid OwnerUserId { get; set; }

        /// <summary>
        /// Số dư, đơn vị đồng. Chỉ tính năng thu chi được sửa, trong transaction đang khóa dòng quỹ
        /// </summary>
        public decimal Balance { get; set; }

        /// <summary>
        /// Lúc khoản thu chi ĐẦU TIÊN được ghi, ở bất kỳ trạng thái nào. Đã có giá trị thì không bao giờ về null
        /// </summary>
        public DateTime? FirstTransactionAt { get; set; }

        /// <summary>
        /// Mã app sinh cho một lần tạo quỹ, duy nhất — chống tạo trùng khi bấm nhiều lần hoặc thử lại
        /// </summary>
        public Guid CreateRequestId { get; set; }
    }
}
