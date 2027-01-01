namespace Project.SoQuy.Domain.Share.Enums.AccountDeletions
{
    /// <summary>
    /// Các việc dọn bên ngoài DB sau khi xóa dữ liệu
    /// </summary>
    [Flags]
    public enum DeletionCleanupSteps
    {
        /// <summary>Không có</summary>
        None = 0,

        /// <summary>Gửi email xóa xong</summary>
        Email = 1,

        /// <summary>Ngắt quyền ở Google / Apple</summary>
        Revocation = 2,

        /// <summary>Xóa tệp đã tải lên</summary>
        Files = 4
    }
}
