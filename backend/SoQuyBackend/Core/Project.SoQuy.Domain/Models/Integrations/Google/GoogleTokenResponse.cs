using System.Text.Json.Serialization;

namespace Project.SoQuy.Domain.Models.Integrations.Google
{
    /// <summary>
    /// Phản hồi của địa chỉ token Google khi đổi mã ủy quyền
    /// </summary>
    public sealed class GoogleTokenResponse
    {
        [JsonPropertyName("id_token")]
        public string? IdToken { get; set; }

        /// <summary>Chỉ có khi Google cho quyền truy cập ngoại tuyến</summary>
        [JsonPropertyName("refresh_token")]
        public string? RefreshToken { get; set; }
    }
}
