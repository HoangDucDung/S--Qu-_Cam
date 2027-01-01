using System.Text.Json.Serialization;

namespace Project.SoQuy.Domain.Models.Integrations.Apple
{
    public sealed class AppleTokenResponse
    {
        [JsonPropertyName("id_token")]
        public string? IdentityToken { get; set; }

        [JsonPropertyName("refresh_token")]
        public string? RefreshToken { get; set; }
    }
}
