using System.Text.RegularExpressions;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Domain.Share.Constants.Storage;
using Project.SoQuy.Domain.Share.Enums.Storage;
using Project.SoQuy.Domain.Storage;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Storage
{
    /// <summary>
    /// Lưu tệp trên hệ thống tệp của máy chủ, dưới <see cref="IStorageConfig.RootPath"/>, theo
    /// <c>&lt;khu&gt;/&lt;ownerId&gt;/&lt;guid&gt;.&lt;ext&gt;</c> (chủ là người dùng hoặc quỹ).
    /// Tên tệp là GUID mới sinh + phần mở rộng suy từ định dạng thật.
    /// </summary>
    internal sealed partial class LocalFileStorage(ILazyloadProvider lazyloadProvider) : IFileStorage
    {
        private static readonly Dictionary<string, string> _extensions = new(StringComparer.OrdinalIgnoreCase)
        {
            ["image/jpeg"] = ".jpg",
            ["image/png"] = ".png",
            ["image/webp"] = ".webp"
        };

        private IStorageConfig StorageConfig => lazyloadProvider.LazyGetRequiredService<IStorageConfig>();

        public async Task<string> SaveAsync(StorageArea area, Guid ownerId, Stream content, string contentType, CancellationToken cancellationToken = default)
        {
            if (!_extensions.TryGetValue(contentType, out var extension))
                throw new ArgumentException($"Content type '{contentType}' không được hỗ trợ.", nameof(contentType));
            if (ownerId == Guid.Empty)
                throw new ArgumentException("Thiếu người dùng sở hữu tệp.", nameof(ownerId));

            var storedFileName = $"{StorageConstants.FolderOf(area)}/{ownerId:D}/{Guid.NewGuid():D}{extension}";
            var fullPath = ResolvePath(storedFileName);

            // Tạo thư mục của đúng người dùng TRƯỚC, rồi mới ghi tệp
            Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);

            try
            {
                await using var fileStream = new FileStream(fullPath, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, useAsync: true);
                await content.CopyToAsync(fileStream, cancellationToken);
            }
            catch
            {
                // Không để lại tệp ghi dở
                File.Delete(fullPath);
                throw;
            }

            return storedFileName;
        }

        public Task DeleteAsync(string storedFileName, CancellationToken cancellationToken = default)
        {
            var fullPath = ResolvePath(storedFileName);
            if (File.Exists(fullPath))
                File.Delete(fullPath);

            // Cố ý KHÔNG xoá thư mục người dùng khi rỗng: request khác có thể vừa tạo nó để ghi tệp (đua) —
            // thư mục được dọn khi xoá tài khoản (DeleteOwnerAsync)
            return Task.CompletedTask;
        }

        public Task DeleteOwnerAsync(Guid ownerId, CancellationToken cancellationToken = default)
        {
            if (ownerId == Guid.Empty)
                throw new ArgumentException("Thiếu người dùng sở hữu tệp.", nameof(ownerId));

            foreach (var area in Enum.GetValues<StorageArea>())
            {
                var directory = Path.Combine(RootFullPath, StorageConstants.FolderOf(area), ownerId.ToString("D"));
                if (Directory.Exists(directory))
                    Directory.Delete(directory, recursive: true);
            }

            return Task.CompletedTask;
        }

        public Task<bool> ExistsAsync(string storedFileName, CancellationToken cancellationToken = default)
        {
            return Task.FromResult(File.Exists(ResolvePath(storedFileName)));
        }

        public Task<Stream?> OpenReadAsync(string storedFileName, CancellationToken cancellationToken = default)
        {
            var fullPath = ResolvePath(storedFileName);
            Stream? stream = File.Exists(fullPath)
                ? new FileStream(fullPath, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, useAsync: true)
                : null;
            return Task.FromResult(stream);
        }

        public string GetPublicUrl(string storedFileName)
        {
            return $"{StorageConfig.PublicBaseUrl.TrimEnd('/')}/{ToRelativeKey(storedFileName)}";
        }

        private string RootFullPath => Path.GetFullPath(StorageConfig.RootPath);

        /// <summary>
        /// Khoá hợp lệ → trả nguyên.
        /// Mọi dạng khác (<c>..</c>, dấu <c>\</c>, khu lạ, đuôi lạ) → <see cref="ArgumentException"/>.
        /// </summary>
        private static string ToRelativeKey(string storedFileName)
        {
            if (!string.IsNullOrEmpty(storedFileName) && KeyPattern().IsMatch(storedFileName)) return storedFileName;

            throw new ArgumentException("Tên tệp không hợp lệ.", nameof(storedFileName));
        }

        /// <summary>
        /// Ghép đường dẫn tuyệt đối và chặn path traversal: khoá phải đúng mẫu VÀ đường dẫn cuối nằm trong thư mục gốc.
        /// </summary>
        private string ResolvePath(string storedFileName)
        {
            var root = RootFullPath;
            var fullPath = Path.GetFullPath(Path.Combine(root, ToRelativeKey(storedFileName)));
            var rootWithSeparator = Path.EndsInDirectorySeparator(root) ? root : root + Path.DirectorySeparatorChar;
            if (!fullPath.StartsWith(rootWithSeparator, OperatingSystem.IsWindows() ? StringComparison.OrdinalIgnoreCase : StringComparison.Ordinal))
                throw new ArgumentException("Tên tệp không hợp lệ.", nameof(storedFileName));

            return fullPath;
        }

        // Thêm StorageArea mới → thêm tên thư mục vào nhóm đầu của mẫu này
        [GeneratedRegex("^(avatars|funds)/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|webp)$")]
        private static partial Regex KeyPattern();
    }
}
