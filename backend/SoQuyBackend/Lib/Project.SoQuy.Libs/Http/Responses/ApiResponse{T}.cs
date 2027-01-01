namespace Project.SoQuy.Libs.Http.Responses
{
    /// <summary>
    /// Wrapper chuẩn hóa response trả về cho toàn bộ hệ thống API.
    /// Dùng factory methods <see cref="Ok(T, string)"/> và <see cref="Fail(int, string)"/> để khởi tạo.
    /// </summary>
    /// <typeparam name="T">Kiểu dữ liệu của payload trả về.</typeparam>
    public class ApiResponse<T>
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
        /// Dữ liệu trả về khi request thành công. Null khi thất bại.
        /// </summary>
        public T? Data { get; set; }

        /// <summary>
        /// Tạo response thành công kèm dữ liệu.
        /// </summary>
        /// <param name="data">Dữ liệu trả về.</param>
        /// <param name="message">Thông điệp mô tả. Mặc định: "Thành công."</param>
        public static ApiResponse<T> Ok(T data, string message = "Thành công.")
            => new() { IsSuccess = true, Data = data, Message = message, ErrorCode = 0 };

        /// <summary>
        /// Tạo response thất bại kèm mã lỗi và thông điệp.
        /// </summary>
        /// <param name="errorCode">Mã lỗi nội bộ từ <c>ErrorCode</c> constants.</param>
        /// <param name="message">Thông điệp lỗi từ <c>ErrorCodeMessage</c> constants.</param>
        public static ApiResponse<T> Fail(int errorCode, string message)
            => new() { IsSuccess = false, ErrorCode = errorCode, Message = message };

        /// <summary>
        /// Tạo response thất bại chỉ với thông điệp (không có mã lỗi cụ thể).
        /// </summary>
        /// <param name="message">Thông điệp lỗi.</param>
        public static ApiResponse<T> Fail(string message)
            => new() { IsSuccess = false, ErrorCode = 0, Message = message };
    }
}
