using System.Text.Json.Serialization;

namespace Project.SoQuy.Integration.IdentityTokens
{
    /// <summary>
    /// Phản hồi của địa chỉ khoá công khai (JWKS): các khoá nhà cung cấp dùng ký ID token
    /// </summary>
    public sealed class PublicKeySet
    {
        /// <summary>Danh sách khoá</summary>
        [JsonPropertyName("keys")]
        public List<PublicKey> Keys { get; set; } = [];
    }
}
