using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Domain.Share.Constants.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Libs.Constants.ErrorMessage;

namespace Project.SoQuy.Application.Contract.DTOs.Funds
{
    /// <summary>
    /// Body của <c>POST /Funds</c>. Chuỗi được bỏ dấu cách hai đầu ngay khi gán, nên độ dài đo sau khi bỏ
    /// </summary>
    public class CreateFundDto
    {
        /// <summary>
        /// UUID app sinh khi mở màn tạo quỹ, gửi lại nguyên mã đó ở mọi lần thử. UUID rỗng coi như không gửi
        /// </summary>
        [Display(Name = "Mã yêu cầu")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        public Guid? RequestId { get; set => field = value == Guid.Empty ? null : value; }

        /// <summary>
        /// Tên quỹ, trùng tên là hợp lệ
        /// </summary>
        [Display(Name = "Tên quỹ")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [MaxLength(FundFieldConstants.NameMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string Name { get; set => field = value?.Trim() ?? string.Empty; } = string.Empty;

        /// <summary>
        /// Loại quỹ: 1 Du lịch, 2 Câu lạc bộ, 3 Gia đình, 4 Lớp, 5 Khác
        /// </summary>
        [Display(Name = "Loại quỹ")]
        [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
        [EnumDataType(typeof(FundType), ErrorMessage = ErrorMessage.ValidationInvalidFormat)]
        public FundType? Type { get; set; }

        /// <summary>
        /// Tên loại tự đặt. Bị bỏ qua khi loại khác 5; trống → app hiển thị "Khác"
        /// </summary>
        [Display(Name = "Tên loại quỹ")]
        [MaxLength(FundFieldConstants.CustomTypeNameMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? CustomTypeName { get; set => field = value?.Trim(); }

        /// <summary>
        /// Mô tả, không bắt buộc
        /// </summary>
        [Display(Name = "Mô tả")]
        [MaxLength(FundFieldConstants.DescriptionMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
        public string? Description { get; set => field = value?.Trim(); }

        /// <summary>
        /// Khoản thành viên ghi có cần chủ quỹ duyệt không. Không gửi → true
        /// </summary>
        [Display(Name = "Quy tắc duyệt")]
        public bool RequiresApproval { get; set; } = true;
    }
}
