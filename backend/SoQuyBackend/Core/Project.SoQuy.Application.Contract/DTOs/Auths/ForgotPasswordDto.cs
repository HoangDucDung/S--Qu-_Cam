using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;
namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// Yêu cầu gửi mã đặt lại mật khẩu
    /// </summary>
    public class ForgotPasswordDto
    {
        /// <summary>Email tài khoản</summary>
        [Display(Name = "Email")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.EmailMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        [EmailAddress(ErrorMessage = ErrorMessage.ValidationInvalidFormat)]
        public string Email { get; set; } = string.Empty;
    }
}
