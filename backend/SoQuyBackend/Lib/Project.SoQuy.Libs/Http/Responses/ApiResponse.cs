namespace Project.SoQuy.Libs.Http.Responses
{
    /// <summary>
    /// Wrapper chuẩn hóa response không cần trả kèm dữ liệu.
    /// Dùng cho các endpoint chỉ báo thành công hay không, như xóa.
    /// </summary>
    public class ApiResponse
    {
        /// <summary>
        /// Cho biết request có thành công hay không.
        /// </summary>
        public bool IsSuccess { get; set; }

        /// <summary>
        /// Mã lỗi nội bộ, tương ứng với các hằng số trong <c>ErrorCode</c>. Bằng 0 khi thành công.
        /// </summary>
        public int ErrorCode { get; set; }

        /// <summary>
        /// Thông điệp mô tả kết quả, tương ứng với các hằng số trong <c>ErrorCodeMessage</c>.
        /// </summary>
        public string Message { get; set; } = string.Empty;

        /// <summary>
        /// Tạo response thành công không kèm dữ liệu.
        /// </summary>
        /// <param name="message">Thông điệp mô tả. Mặc định: "Thành công."</param>
        public static ApiResponse Ok(string message = "Thành công.")
            => new() { IsSuccess = true, Message = message, ErrorCode = 0 };

        /// <summary>
        /// Tạo response thất bại kèm mã lỗi và thông điệp.
        /// </summary>
        /// <param name="errorCode">Mã lỗi nội bộ từ <c>ErrorCode</c> constants.</param>
        /// <param name="message">Thông điệp lỗi từ <c>ErrorCodeMessage</c> constants.</param>
        public static ApiResponse Fail(int errorCode, string message)
            => new() { IsSuccess = false, ErrorCode = errorCode, Message = message };

        /// <summary>
        /// Tạo response thất bại chỉ với thông điệp.
        /// </summary>
        /// <param name="message">Thông điệp lỗi.</param>
        public static ApiResponse Fail(string message)
            => new() { IsSuccess = false, ErrorCode = 0, Message = message };
    }
}
