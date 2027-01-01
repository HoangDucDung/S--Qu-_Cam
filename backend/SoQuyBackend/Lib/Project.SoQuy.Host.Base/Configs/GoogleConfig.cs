using Project.SoQuy.Domain.Share.Config;

namespace Project.SoQuy.Host.Base.Configs
{
    internal class GoogleConfig : IGoogleConfig
    {
        public string KeysUrl { get; set; } = string.Empty;
        public string[] Issuers { get; set; } = [];
        public string[] ClientIds { get; set; } = [];
        public TimeSpan KeysLifetime { get; set; }
        public TimeSpan ClockSkew { get; set; }
    }
}
