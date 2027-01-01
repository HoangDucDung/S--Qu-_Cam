using System.Text.Json.Serialization;

namespace Project.SoQuy.Domain.Models.Integrations.Apple
{
    /// <summary>
    /// Phản hồi của <c>https://appleid.apple.com/auth/keys</c>: các khoá công khai Apple dùng ký identity token
    /// </summary>
    public class AppleJsonWebKeySet
    {
        /// <summary>Danh sách khoá</summary>
        [JsonPropertyName("keys")]
        public List<AppleJsonWebKey> Keys { get; set; } = [];
    }
}
