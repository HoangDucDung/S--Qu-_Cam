using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Business;
using Project.SoQuy.Application.Services.Business;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Managers.Base;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Domain.Share.Enums.Storage;
using Project.SoQuy.Domain.Storage;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;
using AutoMapper;

namespace Project.SoQuy.Application.Tests.Services.Business
{
    /// <summary>
    /// PUT /User/avatar: kiểm tệp trước khi ghi, lưu vào avatars/&lt;userId&gt;, xoá ảnh cũ SAU khi lưu,
    /// lỗi lưu hồ sơ → dọn tệp mới, ảnh Google không bị coi là tệp của máy chủ
    /// </summary>
    public class UserServiceAvatarTests
    {
        private const string NewKey = "avatars/new.jpg";

        private readonly Mock<IUserSoQuyManager> _users = new();
        private readonly Mock<IFileStorage> _storage = new();
        private readonly List<string> _calls = [];
        private readonly UserService _service;
        private readonly UserEntity _user = new() { Id = Guid.NewGuid(), UserName = "an", FullName = "An" };

        public UserServiceAvatarTests()
        {
            var storageConfig = new Mock<IStorageConfig>();
            storageConfig.SetupGet(x => x.MaxFileSizeBytes).Returns(5 * 1024 * 1024);
            storageConfig.SetupGet(x => x.AllowedContentTypes).Returns(["image/jpeg", "image/png", "image/webp"]);

            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());

            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            provider.Setup(x => x.LazyGetRequiredService<IMapper>()).Returns(TestMapper.Instance);
            provider.Setup(x => x.LazyGetRequiredService<IUserSoQuyManager>()).Returns(_users.Object);
            provider.Setup(x => x.LazyGetRequiredService<IFileStorage>()).Returns(_storage.Object);
            provider.Setup(x => x.LazyGetRequiredService<IStorageConfig>()).Returns(storageConfig.Object);
            // Manager thật: cùng luật định dạng / dung lượng / mã lỗi với mọi ảnh tải lên
            provider.Setup(x => x.LazyGetRequiredService<IImageUploadManager>()).Returns(new ImageUploadManager(provider.Object));

            _users.Setup(x => x.FindByIdAsync(_user.Id)).ReturnsAsync(_user);
            _users.Setup(x => x.SetAvatarAsync(_user, It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .Callback<UserEntity, string, string, CancellationToken>((u, key, url, _) =>
                {
                    _calls.Add($"set:{key}");
                    u.AvatarStoredFileName = key;
                    u.AvatarUrl = url;
                })
                .Returns(Task.CompletedTask);
            _storage.Setup(x => x.SaveAsync(It.IsAny<StorageArea>(), It.IsAny<Guid>(), It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .Callback(() => _calls.Add("save"))
                .ReturnsAsync(NewKey);
            _storage.Setup(x => x.GetPublicUrl(It.IsAny<string>())).Returns((string key) => $"/media/{key}");
            _storage.Setup(x => x.DeleteAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .Callback<string, CancellationToken>((key, _) => _calls.Add($"delete:{key}"))
                .Returns(Task.CompletedTask);

            _service = new UserService(provider.Object);
        }

        private static AvatarUploadDto File(byte[] bytes, string name = "avatar.jpg") =>
            new() { FileName = name, SizeBytes = bytes.Length, Content = new MemoryStream(bytes) };

        [Fact]
        public async Task DoiAnh_LuuVaoKhuAvatarCuaNguoiDung_TraHoSoMoi()
        {
            var dto = await _service.UpdateAvatarAsync(_user.Id, File(ImageBytes.Jpeg));

            _storage.Verify(x => x.SaveAsync(StorageArea.Avatars, _user.Id, It.IsAny<Stream>(), "image/jpeg", It.IsAny<CancellationToken>()), Times.Once);
            _users.Verify(x => x.SetAvatarAsync(_user, NewKey, $"/media/{NewKey}", It.IsAny<CancellationToken>()), Times.Once);
            Assert.Equal(_user.Id, dto.UserId);
            Assert.Equal($"/media/{NewKey}", dto.AvatarUrl);
        }

        [Fact]
        public async Task CoAnhTuTaiCu_XoaTepCuSauKhiLuuHoSo()
        {
            _user.AvatarStoredFileName = "avatars/old.jpg";
            _user.AvatarUrl = "/media/avatars/old.jpg";

            await _service.UpdateAvatarAsync(_user.Id, File(ImageBytes.Png, "a.png"));

            Assert.Equal(["save", $"set:{NewKey}", "delete:avatars/old.jpg"], _calls);
        }

        [Fact]
        public async Task AnhGoogle_KhongXoaGi()
        {
            _user.AvatarUrl = "https://lh3.googleusercontent.com/a/x";

            await _service.UpdateAvatarAsync(_user.Id, File(ImageBytes.Webp, "a.webp"));

            _storage.Verify(x => x.DeleteAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact]
        public async Task XoaTepCuLoi_VanThanhCong()
        {
            _user.AvatarStoredFileName = "avatars/old.jpg";
            _storage.Setup(x => x.DeleteAsync("avatars/old.jpg", It.IsAny<CancellationToken>())).ThrowsAsync(new IOException("khoá tệp"));

            var dto = await _service.UpdateAvatarAsync(_user.Id, File(ImageBytes.Jpeg));

            Assert.Equal($"/media/{NewKey}", dto.AvatarUrl);
        }

        [Fact]
        public async Task LuuHoSoLoi_DonTepMoi_GiuAnhCu_NemLai()
        {
            _user.AvatarStoredFileName = "avatars/old.jpg";
            _users.Setup(x => x.SetAvatarAsync(_user, It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(new BusinessException(ErrorCode.ContentIsEmpty, "lỗi lưu"));

            await Assert.ThrowsAsync<BusinessException>(() => _service.UpdateAvatarAsync(_user.Id, File(ImageBytes.Jpeg)));

            _storage.Verify(x => x.DeleteAsync(NewKey, It.IsAny<CancellationToken>()), Times.Once);
            _storage.Verify(x => x.DeleteAsync("avatars/old.jpg", It.IsAny<CancellationToken>()), Times.Never);
        }

        public static TheoryData<byte[], long?, int> InvalidFiles => new()
        {
            { [], null, ErrorCode.ImageEmpty },
            { ImageBytes.FakeJpg, null, ErrorCode.ImageInvalidFormat },
            { ImageBytes.Jpeg, 5 * 1024 * 1024 + 1, ErrorCode.ImageTooLarge }
        };

        [Theory]
        [MemberData(nameof(InvalidFiles))]
        public async Task TepKhongHopLe_TuChoiTruocKhiGhi(byte[] bytes, long? size, int errorCode)
        {
            var file = bytes.Length == 0
                ? new AvatarUploadDto()
                : new AvatarUploadDto { FileName = "a.jpg", SizeBytes = size ?? bytes.Length, Content = new MemoryStream(bytes) };

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _service.UpdateAvatarAsync(_user.Id, file));

            Assert.Equal(errorCode, ex.ErrorCode);
            _storage.Verify(x => x.SaveAsync(It.IsAny<StorageArea>(), It.IsAny<Guid>(), It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
            _users.Verify(x => x.SetAvatarAsync(It.IsAny<UserEntity>(), It.IsAny<string>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact]
        public async Task TaiKhoanKhongCon_1003_KhongGhiTep()
        {
            var ex = await Assert.ThrowsAsync<AuthException>(() => _service.UpdateAvatarAsync(Guid.NewGuid(), File(ImageBytes.Jpeg)));

            Assert.Equal(ErrorCode.AccountNotFound, ex.ErrorCode);
            _storage.Verify(x => x.SaveAsync(It.IsAny<StorageArea>(), It.IsAny<Guid>(), It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }
    }
}
