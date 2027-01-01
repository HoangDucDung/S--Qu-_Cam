using Microsoft.AspNetCore.Http;

namespace Project.SoQuy.Application.Contract.DTOs.Business
{
    /// <summary>
    /// Form multipart của <c>PUT /User/avatar</c>. Gom vào một class (thay vì <c>[FromForm] IFormFile</c> ở
    /// tham số) để Swashbuckle sinh được tài liệu Swagger cho tệp tải lên. Controller chuyển sang
    /// <see cref="AvatarUploadDto"/> trước khi gọi service (Application không phụ thuộc HTTP).
    /// </summary>
    public class UpdateAvatarDto
    {
        /// <summary>
        /// Ảnh đại diện (field <c>avatar</c>): JPEG / PNG / WebP theo nội dung thật, ≤ 5 MB. Không gửi → service báo 3011
        /// (không dùng <c>[Required]</c> để giữ đúng mã lỗi đã công bố).
        /// </summary>
        public IFormFile? Avatar { get; set; }
    }
}
