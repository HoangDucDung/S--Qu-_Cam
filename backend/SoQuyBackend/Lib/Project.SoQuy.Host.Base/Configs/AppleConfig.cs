using Project.SoQuy.Domain.Share.Config;

namespace Project.SoQuy.Host.Base.Configs
{
    internal class AppleConfig : IAppleConfig
    {
        public string Url { get; set; } = string.Empty;
        public string KeysUrl { get; set; } = string.Empty;
        public string TokenUrl { get; set; } = string.Empty;
        public string RevokeUrl { get; set; } = string.Empty;
        public TimeSpan KeysLifetime { get; set; }
        public TimeSpan ClientSecretLifetime { get; set; }
        public TimeSpan ClockSkew { get; set; }

        public string[] ClientIds { get; set; } = [];
        public string AppReturnUrl { get; set; } = string.Empty;
        public string TeamId { get; set; } = string.Empty;
        public string KeyId { get; set; } = string.Empty;
        public string PrivateKey { get; set; } = string.Empty;
        public string AndroidReauthRedirectUri { get; set; } = string.Empty;
        public string WebRedirectUri { get; set; } = string.Empty;
    }
}
