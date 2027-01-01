using Moq;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Domain.Share.Enums.Storage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Storage;

namespace Project.SoQuy.Application.Tests.Infrastructure.Storage
{
    /// <summary>
    /// Lưu tệp theo <c>&lt;khu&gt;/&lt;userId&gt;/&lt;tệp&gt;</c>: tạo thư mục trước khi ghi, không lẫn người dùng,
    /// chặn path traversal. Chạy trên thư mục tạm, dọn sau mỗi test.
    /// </summary>
    public sealed class LocalFileStorageTests : IDisposable
    {
        private readonly string _root = Path.Combine(Path.GetTempPath(), $"soquy-tests-{Guid.NewGuid():N}");
        private readonly LocalFileStorage _storage;
        private readonly Guid _userA = Guid.NewGuid();
        private readonly Guid _userB = Guid.NewGuid();

        public LocalFileStorageTests()
        {
            var config = new Mock<IStorageConfig>();
            config.SetupGet(x => x.RootPath).Returns(_root);
            config.SetupGet(x => x.PublicBaseUrl).Returns("/media/");
            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<IStorageConfig>()).Returns(config.Object);
            _storage = new LocalFileStorage(provider.Object);
        }

        public void Dispose()
        {
            if (Directory.Exists(_root)) Directory.Delete(_root, recursive: true);
        }

        private static MemoryStream Content() => new([1, 2, 3]);

        private string FullPath(string key) => Path.Combine(_root, key.Replace('/', Path.DirectorySeparatorChar));

        [Theory]
        [InlineData(StorageArea.Avatars, "avatars", "image/jpeg", ".jpg")]
        [InlineData(StorageArea.Avatars, "avatars", "image/png", ".png")]
        [InlineData(StorageArea.Avatars, "avatars", "image/webp", ".webp")]
        [InlineData(StorageArea.Funds, "funds", "image/jpeg", ".jpg")]
        public async Task Luu_TaoThuMucNguoiDung_RoiGhiTep(StorageArea area, string folder, string contentType, string extension)
        {
            Assert.False(Directory.Exists(Path.Combine(_root, folder, _userA.ToString())));

            var key = await _storage.SaveAsync(area, _userA, Content(), contentType);

            Assert.StartsWith($"{folder}/{_userA}/", key);
            Assert.EndsWith(extension, key);
            Assert.True(File.Exists(FullPath(key)));
            Assert.Equal([1, 2, 3], await File.ReadAllBytesAsync(FullPath(key)));
            Assert.Equal($"/media/{key}", _storage.GetPublicUrl(key));
        }

        [Fact]
        public async Task HaiNguoiDung_KhongLanThuMuc()
        {
            var keyA = await _storage.SaveAsync(StorageArea.Avatars, _userA, Content(), "image/jpeg");
            var keyB = await _storage.SaveAsync(StorageArea.Avatars, _userB, Content(), "image/jpeg");

            Assert.Single(Directory.GetFiles(Path.Combine(_root, "avatars", _userA.ToString())));
            Assert.Single(Directory.GetFiles(Path.Combine(_root, "avatars", _userB.ToString())));
            Assert.Contains(_userA.ToString(), keyA);
            Assert.Contains(_userB.ToString(), keyB);
        }

        [Fact]
        public async Task XoaTep_GiuThuMucNguoiDung_KhongLoiKhiTepDaMat()
        {
            var key = await _storage.SaveAsync(StorageArea.Avatars, _userA, Content(), "image/jpeg");

            await _storage.DeleteAsync(key);
            await _storage.DeleteAsync(key);

            Assert.False(File.Exists(FullPath(key)));
            Assert.True(Directory.Exists(Path.Combine(_root, "avatars", _userA.ToString())));
        }

        [Fact]
        public async Task XoaNguoiDung_XoaMoiKhu_GiuNguoiKhac()
        {
            await _storage.SaveAsync(StorageArea.Avatars, _userA, Content(), "image/jpeg");
            var keyB = await _storage.SaveAsync(StorageArea.Avatars, _userB, Content(), "image/jpeg");

            await _storage.DeleteOwnerAsync(_userA);
            await _storage.DeleteOwnerAsync(_userA);

            foreach (var folder in new[] { "avatars" })
                Assert.False(Directory.Exists(Path.Combine(_root, folder, _userA.ToString())));
            Assert.True(File.Exists(FullPath(keyB)));
        }

        [Fact]
        public async Task XoaNguoiDung_KhongDungAnhQuy_XoaTheoMaQuyMoiMat()
        {
            var fundId = Guid.NewGuid();
            await _storage.SaveAsync(StorageArea.Avatars, _userA, Content(), "image/jpeg");
            var fundKey = await _storage.SaveAsync(StorageArea.Funds, fundId, Content(), "image/jpeg");

            await _storage.DeleteOwnerAsync(_userA);
            Assert.True(File.Exists(FullPath(fundKey)));

            await _storage.DeleteOwnerAsync(fundId);
            Assert.False(Directory.Exists(Path.Combine(_root, "funds", fundId.ToString())));
        }

        [Theory]
        [InlineData("")]
        [InlineData("../x.jpg")]
        [InlineData("../../etc/passwd")]
        [InlineData("avatars/../../a.jpg")]
        [InlineData("avatars/11111111-1111-1111-1111-111111111111/../../../a.jpg")]
        [InlineData("avatars\\11111111-1111-1111-1111-111111111111\\22222222-2222-2222-2222-222222222222.jpg")]
        [InlineData("avatars/11111111-1111-1111-1111-111111111111/22222222-2222-2222-2222-222222222222.exe")]
        [InlineData("secrets/11111111-1111-1111-1111-111111111111/22222222-2222-2222-2222-222222222222.jpg")]
        [InlineData("/avatars/11111111-1111-1111-1111-111111111111/22222222-2222-2222-2222-222222222222.jpg")]
        [InlineData("C:/Windows/win.ini")]
        public async Task KhoaSaiDang_BiTuChoi(string key)
        {
            await Assert.ThrowsAsync<ArgumentException>(() => _storage.DeleteAsync(key));
            await Assert.ThrowsAsync<ArgumentException>(() => _storage.ExistsAsync(key));
            await Assert.ThrowsAsync<ArgumentException>(() => _storage.OpenReadAsync(key));
            Assert.Throws<ArgumentException>(() => _storage.GetPublicUrl(key));
        }

        [Fact]
        public async Task DinhDangLa_HoacThieuChu_BiTuChoi_KhongTaoThuMuc()
        {
            await Assert.ThrowsAsync<ArgumentException>(() => _storage.SaveAsync(StorageArea.Avatars, _userA, Content(), "image/gif"));
            await Assert.ThrowsAsync<ArgumentException>(() => _storage.SaveAsync(StorageArea.Avatars, Guid.Empty, Content(), "image/jpeg"));

            Assert.False(Directory.Exists(Path.Combine(_root, "avatars")));
        }
    }
}
