using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Domain.Share.Constants.Base;
using System.ComponentModel.DataAnnotations;

namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// DTO cho request đăng ký tài khoản
    /// </summary>
    public class RegisterDto
    {
        /// <summary>
        /// Email đăng ký
        /// </summary>
        [Display(Name = "Email")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.EmailMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        [EmailAddress(ErrorMessage = ErrorMessage.ValidationInvalidFormat)]
        public string Email { get; set; } = string.Empty;

        /// <summary>
        /// Mật khẩu (tối thiểu 6 ký tự, có chữ hoa và số)
        /// </summary>
        [Display(Name = "Mật khẩu")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MinLength(UserFieldConstants.PasswordMinLength, ErrorMessage = ErrorMessage.ValidationTooShort)]
        [MaxLength(UserFieldConstants.PasswordMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string Password { get; set; } = string.Empty;

        /// <summary>
        /// Họ và tên đầy đủ — không bắt buộc; bỏ trống → lấy phần trước @ của email
        /// </summary>
        [Display(Name = "Họ và tên")]
        [MaxLength(UserFieldConstants.FullNameMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? FullName { get; set; }

        /// <summary>
        /// Tên người dùng — 3–30 ký tự: chữ không dấu, số, dấu chấm, gạch dưới.
        /// Không gửi (app bản cũ) → dùng email làm tên người dùng.
        /// </summary>
        [Display(Name = "Tên người dùng")]
        [RegularExpression(UserFieldConstants.UserNamePattern, ErrorMessage = ErrorMessage.ValidationUserNameFormat)]
        public string? UserName { get; set; }

        /// <summary>
        /// Phiên bản văn bản pháp lý người dùng đồng ý ở dòng đồng ý của màn đăng ký. Không bắt buộc (app cũ);
        /// khác phiên bản hiện hành → tài khoản tạo ra ở trạng thái chưa đồng ý.
        /// </summary>
        [Display(Name = "Phiên bản điều khoản")]
        [MaxLength(LegalConstants.VersionMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? AcceptedLegalVersion { get; set; }
    }
}
