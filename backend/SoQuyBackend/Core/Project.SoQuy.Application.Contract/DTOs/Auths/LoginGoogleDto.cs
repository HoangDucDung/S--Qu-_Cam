using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Domain.Share.Constants.Base;
namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    public class LoginGoogleDto
    {
        [Display(Name = "Token Google")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.GoogleIdTokenMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string Token { get; set; } = string.Empty;

        /// <summary>
        /// Phiên bản văn bản pháp lý người dùng đồng ý — chỉ dùng khi đăng nhập Google TẠO tài khoản mới;
        /// tài khoản có sẵn không đổi. Không bắt buộc (app cũ).
        /// </summary>
        [Display(Name = "Phiên bản điều khoản")]
        [MaxLength(LegalConstants.VersionMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? AcceptedLegalVersion { get; set; }
    }
}
