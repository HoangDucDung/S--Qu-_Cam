using Moq;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Managers.Base;
using Project.SoQuy.Domain.Models.Business;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Managers.Base
{
    /// <summary>
    /// Giới hạn riêng cho từng loại ảnh: ảnh đại diện 5 MB, ảnh quỹ 10 MB
    /// </summary>
    public class ImageUploadManagerTests
    {
        private const long Mb = 1024 * 1024;

        private readonly ImageUploadManager _manager;

        public ImageUploadManagerTests()
        {
            var config = new Mock<IStorageConfig>();
            config.SetupGet(x => x.MaxFileSizeBytes).Returns(5 * Mb);
            config.SetupGet(x => x.AllowedContentTypes).Returns(["image/jpeg", "image/png", "image/webp"]);
            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<IStorageConfig>()).Returns(config.Object);
            _manager = new ImageUploadManager(provider.Object);
        }

        private static ImageUploadFile File(long size) =>
            new() { FileName = "a.jpg", SizeBytes = size, Content = new MemoryStream(ImageBytes.Jpeg) };

        [Fact]
        public async Task GioiHanChung_5MB()
        {
            Assert.Equal("image/jpeg", await _manager.ValidateUploadAsync(File(5 * Mb)));

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _manager.ValidateUploadAsync(File(5 * Mb + 1)));
            Assert.Equal(ErrorCode.ImageTooLarge, ex.ErrorCode);
            Assert.Contains("5 MB", ex.Message);
        }

        [Fact]
        public async Task GioiHanRieng_10MB()
        {
            Assert.Equal("image/jpeg", await _manager.ValidateUploadAsync(File(10 * Mb), 10 * Mb));

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _manager.ValidateUploadAsync(File(10 * Mb + 1), 10 * Mb));
            Assert.Equal(ErrorCode.ImageTooLarge, ex.ErrorCode);
            Assert.Contains("10 MB", ex.Message);
        }

        [Fact]
        public async Task KhongCoTep_3011()
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(() => _manager.ValidateUploadAsync(null, 10 * Mb));

            Assert.Equal(ErrorCode.ImageEmpty, ex.ErrorCode);
        }
    }
}
