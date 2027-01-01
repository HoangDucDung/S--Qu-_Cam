namespace Project.SoQuy.Libs.Constants.ErrorCode
{
    /// <summary>
    /// Mã lỗi kiểm tra dữ liệu đầu vào (attribute trên DTO) — trả HTTP 400 kèm <c>{ errorcode, message }</c>.
    /// Mã gắn ngay trong <c>ErrorMessage</c> của attribute qua các mẫu ở <c>ErrorMessage.Validation*</c>.
    /// </summary>
    public partial class ErrorCode
    {
        /// <summary>Body / form không đọc được (JSON hỏng, sai kiểu, thiếu body, enum ngoài danh sách)</summary>
        public const int InvalidRequest = 106;

        /// <summary>Thiếu trường bắt buộc (rỗng / chỉ khoảng trắng)</summary>
        public const int FieldRequired = 107;

        /// <summary>Chuỗi dài hơn độ dài được phép lưu</summary>
        public const int FieldTooLong = 108;

        /// <summary>Chuỗi ngắn hơn độ dài tối thiểu</summary>
        public const int FieldTooShort = 109;

        /// <summary>Sai định dạng (email, tên người dùng, …)</summary>
        public const int FieldInvalidFormat = 110;

        /// <summary>Số / danh sách ngoài khoảng cho phép</summary>
        public const int FieldOutOfRange = 111;
    }
}
