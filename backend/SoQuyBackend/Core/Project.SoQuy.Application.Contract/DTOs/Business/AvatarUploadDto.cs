namespace Project.SoQuy.Application.Contract.DTOs.Business
{
    /// <summary>
    /// Tệp ảnh đại diện tải lên, đã tách khỏi IFormFile để tầng Application không phụ thuộc HTTP.
    /// Không có tệp → để mặc định (<see cref="SizeBytes"/> = 0) — service báo 3011.
    /// Stream phải hỗ trợ Seek (đọc chữ ký tệp rồi tua lại để ghi).
    /// </summary>
    public class AvatarUploadDto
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
        /// Nội dung tệp
        /// </summary>
        public Stream Content { get; set; } = Stream.Null;
    }
}
