using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;
using System.ComponentModel.DataAnnotations;

namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// DTO cho request đăng nhập
    /// </summary>
    public class LoginDto
    {
        /// <summary>
        /// Email hoặc tên người dùng (giữ tên trường "email" để app bản cũ không phải đổi)
        /// </summary>
        [Display(Name = "Email hoặc tên người dùng")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.LoginIdentifierMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string Email { get; set; } = string.Empty;

        /// <summary>
        /// Mật khẩu
        /// </summary>
        [Display(Name = "Mật khẩu")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.PasswordMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string Password { get; set; } = string.Empty;
    }
}
