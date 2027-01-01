using System.Text.Json.Serialization;

namespace Project.SoQuy.Domain.Models.Integrations.Apple
{
    /// <summary>
    /// Một khoá công khai RSA trong danh sách <c>https://appleid.apple.com/auth/keys</c>
    /// </summary>
    public class AppleJsonWebKey
    {
        /// <summary>Loại khoá (RSA)</summary>
        [JsonPropertyName("kty")]
        public string Kty { get; set; } = string.Empty;

        /// <summary>Mã khoá — khớp <c>kid</c> ở header identity token</summary>
        [JsonPropertyName("kid")]
        public string Kid { get; set; } = string.Empty;

        /// <summary>Mục đích (sig)</summary>
        [JsonPropertyName("use")]
        public string? Use { get; set; }

        /// <summary>Thuật toán ký (RS256)</summary>
        [JsonPropertyName("alg")]
        public string? Alg { get; set; }

        /// <summary>Modulus RSA (base64url)</summary>
        [JsonPropertyName("n")]
        public string N { get; set; } = string.Empty;

        /// <summary>Số mũ RSA (base64url)</summary>
        [JsonPropertyName("e")]
        public string E { get; set; } = string.Empty;
    }
}
