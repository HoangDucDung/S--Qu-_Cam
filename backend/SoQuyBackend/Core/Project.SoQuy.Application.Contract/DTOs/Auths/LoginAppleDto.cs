using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;

namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// Đăng nhập bằng Apple (iOS và Android)
    /// </summary>
    public class LoginAppleDto
    {
        /// <summary>Identity token (JWT) Apple trả cho app sau khi người dùng đăng nhập</summary>
        [Display(Name = "Token Apple")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.AppleIdentityTokenMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string IdentityToken { get; set; } = string.Empty;

        /// <summary>
        /// Nonce gốc app đã tạo; Apple nhận bản băm SHA-256 (hex) của nó và ghi vào token. Máy chủ băm lại để so —
        /// chống dùng lại token cũ.
        /// </summary>
        [Display(Name = "Nonce")]
        [MaxLength(UserFieldConstants.AppleNonceMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? Nonce { get; set; }

        /// <summary>
        /// Tên Apple đưa cho app ở lần cấp quyền đầu (không có trong token). Tùy chọn; chỉ dùng khi tạo tài khoản mới,
        /// không ghi đè tên của tài khoản đã có.
        /// </summary>
        [Display(Name = "Họ và tên")]
        [MaxLength(UserFieldConstants.AppleFullNameMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? FullName { get; set; }
    }
}
