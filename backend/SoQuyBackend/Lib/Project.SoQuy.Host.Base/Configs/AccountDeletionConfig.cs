using Project.SoQuy.Domain.Share.Config;

namespace Project.SoQuy.Host.Base.Configs
{
    internal class AccountDeletionConfig : IAccountDeletionConfig
    {
        public string EncryptionKey { get; set; } = string.Empty;
    }
}
