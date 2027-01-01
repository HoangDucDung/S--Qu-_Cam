namespace Project.SoQuy.Libs.Constants.ErrorMessage
{
    /// <summary>
    /// Thông điệp kiểm tra dữ liệu đầu vào, dùng làm <c>ErrorMessage</c> của attribute DataAnnotations trên DTO.
    /// Dạng <c>"&lt;mã&gt;|&lt;mẫu câu&gt;"</c>: phần trước <c>|</c> là mã trong <c>ErrorCode</c> (106–111), phần sau là câu
    /// tiếng Việt — framework điền <c>{0}</c> = tên trường (<c>[Display(Name = …)]</c>), <c>{1}</c> / <c>{2}</c> = tham số của
    /// attribute (độ dài, cận dưới / trên). <c>ValidationErrorParser</c> tách lại thành <c>{ errorcode, message }</c>.
    /// </summary>
    public partial class ErrorMessage
    {
        /// <summary>Ký tự ngăn mã lỗi và câu thông báo trong <c>ErrorMessage</c> của attribute</summary>
        public const char ValidationCodeSeparator = '|';

        /// <summary>Body / form không đọc được — không gắn với attribute nào</summary>
        public const string InvalidRequest = "Dữ liệu gửi lên không hợp lệ.";

        /// <summary><c>[Required]</c></summary>
        public const string ValidationRequired = "107|{0} là bắt buộc.";

        /// <summary><c>[MaxLength]</c> / <c>[StringLength]</c> trên chuỗi: {1} = độ dài tối đa</summary>
        public const string ValidationTooLong = "108|{0} tối đa {1} ký tự.";

        /// <summary><c>[MinLength]</c> trên chuỗi: {1} = độ dài tối thiểu</summary>
        public const string ValidationTooShort = "109|{0} phải có ít nhất {1} ký tự.";

        /// <summary>Định dạng chung (<c>[EmailAddress]</c>, <c>[Url]</c>, <c>[EnumDataType]</c>…)</summary>
        public const string ValidationInvalidFormat = "110|{0} không hợp lệ.";

        /// <summary><c>[RegularExpression]</c> của tên người dùng</summary>
        public const string ValidationUserNameFormat = "110|Tên người dùng chỉ gồm 3–30 ký tự: chữ không dấu, số, dấu chấm hoặc gạch dưới.";

        /// <summary><c>[Range]</c>: {1} = cận dưới, {2} = cận trên</summary>
        public const string ValidationOutOfRange = "111|{0} phải từ {1} đến {2}.";

        /// <summary><c>[MaxLength]</c> trên danh sách: {1} = số mục tối đa</summary>
        public const string ValidationTooManyItems = "111|{0} tối đa {1} mục.";
    }
}
