using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Domain.Share.Constants.Base;

namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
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
        /// Họ tên Apple chỉ trả cho app ở LẦN ĐẦU người dùng cho phép — chỉ dùng khi tạo tài khoản mới
        /// </summary>
        [Display(Name = "Họ tên")]
        [MaxLength(UserFieldConstants.FullNameMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? FullName { get; set; }

        /// <summary>
        /// Phiên bản văn bản pháp lý người dùng đồng ý — chỉ dùng khi đăng nhập Apple TẠO tài khoản mới
        /// </summary>
        [Display(Name = "Phiên bản điều khoản")]
        [MaxLength(LegalConstants.VersionMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? AcceptedLegalVersion { get; set; }
    }
}
