using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Domain.Share.Constants.Base;

namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    /// <summary>
    /// Xác nhận tạo tài khoản bằng Apple: gửi lại identity token kèm tên và phiên bản điều khoản đã đồng ý
    /// </summary>
    public class RegisterAppleDto : LoginAppleDto
    {
        /// <summary>Tên người dùng xác nhận (bỏ dấu cách hai đầu khi lưu)</summary>
        [Display(Name = "Họ và tên")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.FullNameMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string FullName { get; set; } = string.Empty;

        /// <summary>Phiên bản văn bản pháp lý người dùng đồng ý — phải là phiên bản hiện hành</summary>
        [Display(Name = "Phiên bản điều khoản")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(LegalConstants.VersionMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string AcceptedLegalVersion { get; set; } = string.Empty;
    }
}
