namespace Project.SoQuy.Domain.Share.Config
{
    /// <summary>
    /// Cấu hình lưu trữ tệp ảnh (đọc từ storage.json → StorageConfig)
    /// </summary>
    public interface IStorageConfig
    {
        /// <summary>
        /// Thư mục gốc lưu tệp trên đĩa, chứa các khu (VD <c>avatars/</c>, <c>funds/</c>) — mỗi khu chia
        /// tiếp theo <c>&lt;ownerId&gt;/</c>. Đường dẫn tương đối được quy đổi theo ContentRoot khi khởi động.
        /// </summary>
        public string RootPath { get; set; }

        /// <summary>
        /// Tiền tố đường dẫn công khai để phục vụ tệp tĩnh (ví dụ: <c>/media</c> → <c>/media/avatars/&lt;userId&gt;/&lt;tệp&gt;</c>)
        /// </summary>
        public string PublicBaseUrl { get; set; }

        /// <summary>
        /// Dung lượng tối đa của một tệp (byte)
        /// </summary>
        public long MaxFileSizeBytes { get; set; }

        /// <summary>
        /// Dung lượng tối đa của ảnh quỹ (byte). Thiếu trong cấu hình → 0, mọi ảnh quỹ bị từ chối
        /// </summary>
        public long MaxFundImageSizeBytes { get; set; }

        /// <summary>
        /// Danh sách content type được chấp nhận
        /// </summary>
        public List<string> AllowedContentTypes { get; set; }
    }
}
