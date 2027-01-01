using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;
using System.ComponentModel.DataAnnotations;

namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// DTO đổi mật khẩu (người dùng đã đăng nhập)
    /// </summary>
    public class ChangePasswordDto
    {
        /// <summary>
        /// Mật khẩu hiện tại — bắt buộc khi tài khoản đã có mật khẩu;
        /// tài khoản Google chưa đặt mật khẩu thì bỏ trống (đặt mật khẩu lần đầu).
        /// </summary>
        [Display(Name = "Mật khẩu hiện tại")]
        [MaxLength(UserFieldConstants.PasswordMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? CurrentPassword { get; set; }

        /// <summary>
        /// Mật khẩu mới (≥ 6 ký tự, có chữ thường, chữ hoa và số — khớp cấu hình Identity)
        /// </summary>
        [Display(Name = "Mật khẩu mới")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MinLength(UserFieldConstants.PasswordMinLength, ErrorMessage = ErrorMessage.ValidationTooShort)]
        [MaxLength(UserFieldConstants.PasswordMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string NewPassword { get; set; } = string.Empty;
    }
}
