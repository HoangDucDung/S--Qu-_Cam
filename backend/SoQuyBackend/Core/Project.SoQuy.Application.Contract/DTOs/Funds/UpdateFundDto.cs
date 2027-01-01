using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Domain.Share.Constants.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Libs.Constants.ErrorMessage;

namespace Project.SoQuy.Application.Contract.DTOs.Funds
{
    /// <summary>
    /// Body của <c>PUT /Funds/{fundId}</c>: gửi đủ các trường, giá trị gửi lên thay giá trị cũ. Chuỗi được bỏ dấu cách hai đầu ngay khi gán
    /// </summary>
    public class UpdateFundDto
    {
        /// <summary>
        /// Tên quỹ, trùng tên là hợp lệ
        /// </summary>
        [Display(Name = "Tên quỹ")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(FundFieldConstants.NameMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string Name { get; set => field = value?.Trim() ?? string.Empty; } = string.Empty;

        /// <summary>
        /// Loại quỹ: 1 Du lịch, 2 Câu lạc bộ, 3 Gia đình, 4 Lớp, 5 Khác. Không đổi được khi quỹ đã từng có giao dịch
        /// </summary>
        [Display(Name = "Loại quỹ")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [EnumDataType(typeof(FundType), ErrorMessage = ErrorMessage.ValidationInvalidFormat)]
        public FundType? Type { get; set; }

        /// <summary>
        /// Tên loại tự đặt. Bị bỏ qua khi loại khác 5; khóa cùng loại quỹ
        /// </summary>
        [Display(Name = "Tên loại quỹ")]
        [MaxLength(FundFieldConstants.CustomTypeNameMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? CustomTypeName { get; set => field = value?.Trim(); }

        /// <summary>
        /// Mô tả. Trống → xóa mô tả
        /// </summary>
        [Display(Name = "Mô tả")]
        [MaxLength(FundFieldConstants.DescriptionMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? Description { get; set => field = value?.Trim(); }

        /// <summary>
        /// Khoản thành viên ghi có cần chủ quỹ duyệt không. Chỉ áp dụng cho khoản ghi sau khi đổi
        /// </summary>
        [Display(Name = "Quy tắc duyệt")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        public bool? RequiresApproval { get; set; }
    }
}
