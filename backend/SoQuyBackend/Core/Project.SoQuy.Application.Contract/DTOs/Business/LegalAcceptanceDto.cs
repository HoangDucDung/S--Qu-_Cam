using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Libs.Constants.ErrorMessage;

namespace Project.SoQuy.Application.Contract.DTOs.Business
{
    /// <summary>
    /// Người dùng đồng ý văn bản pháp lý — <c>PUT /api/User/legal-acceptance</c>
    /// </summary>
    public class LegalAcceptanceDto
    {
        /// <summary>
        /// Phiên bản người dùng đang xem và đồng ý (lấy từ <c>legalVersion</c> của hồ sơ); phải trùng phiên bản hiện hành
        /// </summary>
        [Display(Name = "Phiên bản điều khoản")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(LegalConstants.VersionMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string Version { get; set; } = string.Empty;
    }
}
