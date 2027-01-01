namespace Project.SoQuy.Domain.Share.Enums.Funds
{
    /// <summary>
    /// Việc được ghi vào nhật ký quỹ. Giá trị lưu trong DB: chỉ thêm số mới, không đổi số cũ
    /// </summary>
    public enum FundAuditAction
    {
        /// <summary>Tạo quỹ</summary>
        Created = 1,

        /// <summary>Sửa thông tin hoặc ảnh quỹ</summary>
        Updated = 2,

        /// <summary>Xóa quỹ tạo nhầm</summary>
        Deleted = 3
    }
}
