namespace Project.SoQuy.Domain.Share.Enums.Storage
{
    /// <summary>
    /// Khu lưu tệp theo tính năng. Mỗi khu là một thư mục dưới <c>StorageConfig:RootPath</c>,
    /// bên trong chia tiếp theo mã người dùng sở hữu: <c>&lt;khu&gt;/&lt;userId&gt;/&lt;tệp&gt;</c>.
    /// Tên thư mục: <c>StorageConstants.FolderOf</c>.
    /// </summary>
    public enum StorageArea
    {
        /// <summary>Ảnh đại diện người dùng tự tải lên</summary>
        Avatars = 1
    }
}
