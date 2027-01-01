using Microsoft.AspNetCore.Http;

namespace Project.SoQuy.Application.Contract.DTOs.Funds
{
    /// <summary>
    /// Form multipart của <c>PUT /Funds/{fundId}/image</c>. Gom vào một class để Swashbuckle sinh được tài liệu cho tệp tải lên.
    /// Controller chuyển sang <see cref="FundImageUploadDto"/> trước khi gọi service (Application không phụ thuộc HTTP).
    /// </summary>
    public class UpdateFundImageDto
    {
        /// <summary>
        /// Ảnh quỹ (field <c>image</c>): JPEG / PNG / WebP theo nội dung thật, ≤ 10 MB. Không gửi → service báo 3011
        /// </summary>
        public IFormFile? Image { get; set; }
    }
}
