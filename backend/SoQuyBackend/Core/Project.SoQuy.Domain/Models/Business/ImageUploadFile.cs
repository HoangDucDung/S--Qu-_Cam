namespace Project.SoQuy.Domain.Models.Business
{
    /// <summary>
    /// Tệp ảnh chờ kiểm tra trước khi lưu
    /// </summary>
    public class ImageUploadFile
    {
        /// <summary>
        /// Tên tệp gốc do client gửi
        /// </summary>
        public string FileName { get; set; } = string.Empty;

        /// <summary>
        /// Dung lượng tệp (byte)
        /// </summary>
        public long SizeBytes { get; set; }

        /// <summary>
        /// Nội dung tệp, phải hỗ trợ Seek
        /// </summary>
        public Stream Content { get; set; } = Stream.Null;
    }
}
