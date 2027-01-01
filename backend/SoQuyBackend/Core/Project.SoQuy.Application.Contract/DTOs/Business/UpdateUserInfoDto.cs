using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;
using System.ComponentModel.DataAnnotations;

namespace Project.SoQuy.Application.Contract.DTOs.Business
{
    /// <summary>
    /// Body của PUT /User — màn Hồ sơ → "Thông tin chung"
    /// </summary>
    public class UpdateUserInfoDto
    {
        /// <summary>
        /// Họ và tên đầy đủ (một ô)
        /// </summary>
        [Display(Name = "Họ và tên")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.FullNameMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string FullName { get; set; } = string.Empty;

        /// <summary>
        /// Số di động Việt Nam (chấp nhận "+84", khoảng trắng, dấu chấm) — null / rỗng = xoá số
        /// </summary>
        [Display(Name = "Số điện thoại")]
        [MaxLength(UserFieldConstants.PhoneNumberMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? PhoneNumber { get; set; }
    }
}
