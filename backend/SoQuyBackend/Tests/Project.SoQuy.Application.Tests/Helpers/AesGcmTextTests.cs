using System.Security.Cryptography;
using Project.SoQuy.Libs.Helpers;

namespace Project.SoQuy.Application.Tests.Helpers
{
    /// <summary>
    /// Mã hóa token ngắt quyền và email giữ tạm trong lúc chờ xóa tài khoản
    /// </summary>
    public class AesGcmTextTests
    {
        private static string NewKey() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(AesGcmText.KeySizeInBytes));

        private readonly string _key = NewKey();

        [Theory]
        [InlineData("")]
        [InlineData("1//0g-refresh-token")]
        [InlineData("{\"Email\":\"nguyễn.ân@ví-dụ.vn\"}")]
        public void KhuHoi(string text)
        {
            Assert.Equal(text, AesGcmText.Decrypt(AesGcmText.Encrypt(text, _key), _key));
        }

        [Fact]
        public void HaiLanMaHoa_KhacNhau_KhongLoNoiDung()
        {
            var first = AesGcmText.Encrypt("bi-mat", _key);

            Assert.NotEqual(first, AesGcmText.Encrypt("bi-mat", _key));
            Assert.DoesNotContain("bi-mat", first);
        }

        [Fact]
        public void SaiKhoa_NemLoi()
        {
            var encrypted = AesGcmText.Encrypt("bi-mat", _key);

            Assert.ThrowsAny<CryptographicException>(() => AesGcmText.Decrypt(encrypted, NewKey()));
        }

        [Theory]
        [InlineData(0)]   // nonce
        [InlineData(12)]  // tag
        [InlineData(28)]  // bản mã
        public void DuLieuBiSua_NemLoi(int index)
        {
            var bytes = Convert.FromBase64String(AesGcmText.Encrypt("bi-mat", _key));
            bytes[index] ^= 1;

            Assert.ThrowsAny<CryptographicException>(() => AesGcmText.Decrypt(Convert.ToBase64String(bytes), _key));
        }

        [Theory]
        [InlineData("khong phai base64!")]
        [InlineData("AAAA")]
        public void KhongDungDang_NemLoi(string cipherText)
        {
            Assert.Throws<CryptographicException>(() => AesGcmText.Decrypt(cipherText, _key));
        }
    }
}
