using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Domain.Share.Constants.Auths;
namespace Project.SoQuy.Application.Contract.DTOs.Auths
{
    public class ConfirmEnable2FADto
    {
        [Display(Name = "Mã xác thực")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(UserFieldConstants.VerificationCodeMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string Code { get; set; } = string.Empty;
    }
}
