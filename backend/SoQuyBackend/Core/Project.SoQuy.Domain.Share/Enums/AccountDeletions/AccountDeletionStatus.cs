namespace Project.SoQuy.Domain.Share.Enums.AccountDeletions
{
    /// <summary>
    /// Trạng thái yêu cầu xóa tài khoản. Giá trị lưu trong DB và nằm trong biểu thức cột <c>PendingUserId</c>: không đổi số cũ
    /// </summary>
    public enum AccountDeletionStatus
    {
        /// <summary>Đang chờ tới ngày xóa hẳn, còn hủy được</summary>
        Pending = 1,

        /// <summary>Người dùng đã chọn giữ tài khoản</summary>
        Cancelled = 2,

        /// <summary>Đã xóa dữ liệu, đang gửi email, ngắt quyền và xóa tệp</summary>
        DataDeleted = 3,

        /// <summary>Đã xong. Còn việc bỏ dở thì xem <see cref="DeletionCleanupSteps"/></summary>
        Completed = 4
    }
}
