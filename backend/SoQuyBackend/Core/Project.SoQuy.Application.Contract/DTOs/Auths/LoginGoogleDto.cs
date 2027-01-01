using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;

namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// Đăng nhập bằng Google
    /// </summary>
    public class LoginGoogleDto
    {
        /// <summary>ID token (JWT) Google trả cho app</summary>
        [Display(Name = "Token Google")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.GoogleIdTokenMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string Token { get; set; } = string.Empty;
    }
}
