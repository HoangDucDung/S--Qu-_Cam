using System.Text.Json.Serialization;

namespace Project.SoQuy.Integration.OAuth
{
    /// <summary>
    /// Phản hồi lỗi theo chuẩn OAuth 2.0 (RFC 6749, mục 5.2)
    /// </summary>
    internal sealed class OAuthErrorResponse
    {
        [JsonPropertyName("error")]
        public string? Error { get; set; }
    }
}
