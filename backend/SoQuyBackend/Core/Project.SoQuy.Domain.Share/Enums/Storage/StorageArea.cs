namespace Project.SoQuy.Domain.Share.Enums.Storage
{
    /// <summary>
    /// Khu lưu tệp theo tính năng. Mỗi khu là một thư mục dưới <c>StorageConfig:RootPath</c>,
    /// bên trong chia tiếp theo mã chủ sở hữu (người dùng hoặc quỹ): <c>&lt;khu&gt;/&lt;ownerId&gt;/&lt;tệp&gt;</c>.
    /// Tên thư mục: <c>StorageConstants.FolderOf</c>.
    /// </summary>
    public enum StorageArea
    {
        /// <summary>Ảnh đại diện người dùng tự tải lên</summary>
        Avatars = 1,

        /// <summary>Ảnh quỹ, chia theo mã QUỸ chứ không theo người tải lên: người đó xóa tài khoản thì ảnh của quỹ vẫn còn</summary>
        Funds = 2
    }
}
