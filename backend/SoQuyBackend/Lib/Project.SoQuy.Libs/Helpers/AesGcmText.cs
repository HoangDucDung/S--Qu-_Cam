using System.Security.Cryptography;
using System.Text;

namespace Project.SoQuy.Libs.Helpers
{
    /// <summary>
    /// Mã hóa chuỗi ngắn bằng AES-256-GCM. Kết quả là base64 của <c>nonce (12) + tag (16) + bản mã</c>; nonce ngẫu nhiên nên hai lần mã hóa
    /// cùng một chuỗi cho kết quả khác nhau.
    /// </summary>
    public static class AesGcmText
    {
        /// <summary>Độ dài khóa</summary>
        public const int KeySizeInBytes = 32;

        private static readonly int NonceSize = AesGcm.NonceByteSizes.MaxSize;
        private static readonly int TagSize = AesGcm.TagByteSizes.MaxSize;

        /// <summary>Mã hóa <paramref name="plainText"/> bằng khóa base64 <paramref name="base64Key"/> (32 byte)</summary>
        public static string Encrypt(string plainText, string base64Key)
        {
            var plain = Encoding.UTF8.GetBytes(plainText);
            var output = new byte[NonceSize + TagSize + plain.Length];
            var nonce = output.AsSpan(0, NonceSize);
            RandomNumberGenerator.Fill(nonce);

            using var aes = new AesGcm(Convert.FromBase64String(base64Key), TagSize);
            aes.Encrypt(nonce, plain, output.AsSpan(NonceSize + TagSize), output.AsSpan(NonceSize, TagSize));
            return Convert.ToBase64String(output);
        }

        /// <summary>
        /// Giải mã chuỗi do <see cref="Encrypt"/> tạo ra. Sai khóa, dữ liệu bị sửa hoặc không đúng dạng → <see cref="CryptographicException"/>,
        /// không bao giờ trả chuỗi rác.
        /// </summary>
        public static string Decrypt(string cipherText, string base64Key)
        {
            byte[] input;
            try
            {
                input = Convert.FromBase64String(cipherText);
            }
            catch (FormatException ex)
            {
                throw new CryptographicException("Dữ liệu mã hóa không đúng dạng.", ex);
            }

            if (input.Length < NonceSize + TagSize)
                throw new CryptographicException("Dữ liệu mã hóa không đúng dạng.");

            var plain = new byte[input.Length - NonceSize - TagSize];
            using var aes = new AesGcm(Convert.FromBase64String(base64Key), TagSize);
            aes.Decrypt(input.AsSpan(0, NonceSize), input.AsSpan(NonceSize + TagSize), input.AsSpan(NonceSize, TagSize), plain);
            return Encoding.UTF8.GetString(plain);
        }
    }
}
