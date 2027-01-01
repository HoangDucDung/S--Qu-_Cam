using Project.SoQuy.Domain.Share.Config;

namespace Project.SoQuy.Host.Base.Configs
{
    internal class GoogleConfig : IGoogleConfig
    {
        public string Url { get; set; } = string.Empty;
    }
}
