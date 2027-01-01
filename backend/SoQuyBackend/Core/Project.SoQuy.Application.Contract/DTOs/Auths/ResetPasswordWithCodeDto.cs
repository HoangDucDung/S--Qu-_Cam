using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;
namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// Xác nhận mã đặt lại mật khẩu — đúng thì máy chủ gửi mật khẩu mới qua email
    /// </summary>
    public class ResetPasswordWithCodeDto
    {
        /// <summary>Email tài khoản (đã dùng ở bước gửi mã)</summary>
        [Display(Name = "Email")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.EmailMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        [EmailAddress(ErrorMessage = ErrorMessage.ValidationInvalidFormat)]
        public string Email { get; set; } = string.Empty;

        /// <summary>Mã OTP 6 số trong email</summary>
        [Display(Name = "Mã xác thực")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.VerificationCodeMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string Code { get; set; } = string.Empty;
    }
}
