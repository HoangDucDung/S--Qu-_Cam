using Project.SoQuy.Domain.Share.Config;

namespace Project.SoQuy.Host.Base.Base.Configs
{
    public class AuthConfig : IAuthConfig
    {
        public string SecretKey { get; set; } = string.Empty;
        public string Issuer { get; set; } = string.Empty;
        public string Audience { get; set; } = string.Empty;
        public int ExpiresTime { get; set; }
        public int RefreshTokenTime { get; set; }
    }
}