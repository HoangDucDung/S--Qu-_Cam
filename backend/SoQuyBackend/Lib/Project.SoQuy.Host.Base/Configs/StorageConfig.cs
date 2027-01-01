using Project.SoQuy.Domain.Share.Config;

namespace Project.SoQuy.Host.Base.Configs
{
    internal class StorageConfig : IStorageConfig
    {
        public string RootPath { get; set; } = string.Empty;

        public string PublicBaseUrl { get; set; } = string.Empty;

        public long MaxFileSizeBytes { get; set; }

        public long MaxFundImageSizeBytes { get; set; }

        public List<string> AllowedContentTypes { get; set; } = [];
    }
}
