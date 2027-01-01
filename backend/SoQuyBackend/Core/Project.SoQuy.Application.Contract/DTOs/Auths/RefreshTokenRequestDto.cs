using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;
namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// DTO dùng chung cho endpoint /refresh-token và /logout.
    /// </summary>
    public class RefreshTokenRequestDto
    {
        /// <summary>
        /// AccessToken đã hết hạn — bắt buộc với /refresh-token, bỏ qua với /logout.
        /// Dùng để pair validation: server so sánh SHA256(accessToken) với AccessTokenHash trong DB.
        /// </summary>
        [Display(Name = "Access token")]
        [MaxLength(UserFieldConstants.AccessTokenMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? AccessToken { get; set; }

        /// <summary>
        /// Giá trị refresh token — bắt buộc.
        /// </summary>
        [Display(Name = "Refresh token")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.RefreshTokenMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string RefreshToken { get; set; } = string.Empty;

        /// <summary>
        /// Tên thiết bị (vd: "iPhone 15", "Chrome/Windows") — tùy chọn, lưu vào DB để trace.
        /// </summary>
        [Display(Name = "Tên thiết bị")]
        [MaxLength(UserFieldConstants.DeviceNameMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? DeviceName { get; set; }
    }
}
