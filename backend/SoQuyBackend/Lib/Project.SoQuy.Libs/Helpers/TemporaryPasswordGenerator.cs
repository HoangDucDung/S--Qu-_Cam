using System.Security.Cryptography;

namespace Project.SoQuy.Libs.Helpers
{
    /// <summary>
    /// Sinh mật khẩu ngẫu nhiên bằng bộ sinh số an toàn mật mã (VD mật khẩu tạm gửi qua email khi quên mật khẩu).
    /// Luôn có ít nhất một ký tự mỗi nhóm (hoa / thường / số) rồi trộn vị trí — đạt quy tắc mặc định của ASP.NET Identity.
    /// Không phụ thuộc nghiệp vụ: bảng ký tự và độ dài do nơi gọi truyền vào (<c>PasswordResetConstants</c>).
    /// </summary>
    public static class TemporaryPasswordGenerator
    {
        /// <summary>
        /// Sinh mật khẩu <paramref name="length"/> ký tự lấy từ 3 bảng ký tự
        /// </summary>
        /// <param name="length">Độ dài, tối thiểu 3 (đủ chỗ cho mỗi nhóm một ký tự)</param>
        /// <param name="uppercase">Bảng chữ hoa (không rỗng) — nên bỏ ký tự dễ nhầm như I, O</param>
        /// <param name="lowercase">Bảng chữ thường (không rỗng)</param>
        /// <param name="digits">Bảng chữ số (không rỗng)</param>
        /// <exception cref="ArgumentOutOfRangeException"><paramref name="length"/> nhỏ hơn 3</exception>
        /// <exception cref="ArgumentException">Một bảng ký tự rỗng</exception>
        public static string Generate(int length, string uppercase, string lowercase, string digits)
        {
            ArgumentOutOfRangeException.ThrowIfLessThan(length, 3);
            ArgumentException.ThrowIfNullOrEmpty(uppercase);
            ArgumentException.ThrowIfNullOrEmpty(lowercase);
            ArgumentException.ThrowIfNullOrEmpty(digits);

            var all = uppercase + lowercase + digits;
            var chars = new char[length];
            // Bảo đảm đủ 3 nhóm ký tự rồi trộn vị trí
            chars[0] = Pick(uppercase);
            chars[1] = Pick(lowercase);
            chars[2] = Pick(digits);
            for (var i = 3; i < chars.Length; i++)
            {
                chars[i] = Pick(all);
            }
            RandomNumberGenerator.Shuffle(chars.AsSpan());
            return new string(chars);
        }

        private static char Pick(string alphabet) => alphabet[RandomNumberGenerator.GetInt32(alphabet.Length)];
    }
}
