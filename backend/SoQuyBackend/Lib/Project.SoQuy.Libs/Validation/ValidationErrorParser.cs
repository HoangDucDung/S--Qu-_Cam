using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;

namespace Project.SoQuy.Libs.Validation
{
    /// <summary>
    /// Tách thông báo lỗi của attribute DataAnnotations dạng <c>"&lt;mã&gt;|&lt;câu&gt;"</c> (xem <c>ErrorMessage.Validation*</c>)
    /// thành mã lỗi + câu hiển thị. Thông báo không mang mã (lỗi đọc JSON / sai kiểu của framework, attribute quên gắn
    /// mẫu) → <see cref="ErrorCode.InvalidRequest"/> + câu chung, không lộ chi tiết nội bộ.
    /// </summary>
    public static class ValidationErrorParser
    {
        /// <summary>Đọc mã + câu từ <paramref name="rawMessage"/>; null / rỗng / không có mã → 106 + câu chung</summary>
        public static (int Code, string Message) Parse(string? rawMessage)
        {
            if (!string.IsNullOrWhiteSpace(rawMessage))
            {
                var separator = rawMessage.IndexOf(ErrorMessage.ValidationCodeSeparator);
                if (separator > 0
                    && int.TryParse(rawMessage.AsSpan(0, separator), out var code)
                    && separator < rawMessage.Length - 1)
                {
                    return (code, rawMessage[(separator + 1)..].Trim());
                }
            }

            return (ErrorCode.InvalidRequest, ErrorMessage.InvalidRequest);
        }
    }
}
