using Project.SoQuy.Domain.Share.Enums.Storage;

namespace Project.SoQuy.Domain.Share.Constants.Storage
{
    /// <summary>
    /// Hằng lưu trữ tệp: tên thư mục của từng khu và độ dài khoá tệp lưu trong DB
    /// </summary>
    public static class StorageConstants
    {
        /// <summary>
        /// Độ dài tối đa khoá tệp (<c>&lt;khu&gt;/&lt;ownerId&gt;/&lt;guid&gt;.&lt;ext&gt;</c>, dài nhất 90 ký tự) —
        /// dùng chung cho cột <c>AvatarStoredFileName</c>, <c>ImageStoredFileName</c>
        /// </summary>
        public const int StoredFileNameMaxLength = 100;

        /// <summary>Tên thư mục của khu trên đĩa và trong đường dẫn công khai</summary>
        public static string FolderOf(StorageArea area) => area switch
        {
            StorageArea.Avatars => "avatars",
            StorageArea.Funds => "funds",
            _ => throw new ArgumentOutOfRangeException(nameof(area), area, "Khu lưu trữ không hợp lệ.")
        };
    }
}
