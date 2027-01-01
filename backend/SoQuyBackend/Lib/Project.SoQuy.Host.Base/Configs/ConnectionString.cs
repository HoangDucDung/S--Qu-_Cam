using Project.SoQuy.Domain.Share.Config;

namespace Project.SoQuy.Host.Base.Base.Configs
{
    public class ConnectionString : IConnectionString
    {
        public string MySql { get; set; } = string.Empty;
    }
}
