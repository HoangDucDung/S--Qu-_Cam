using Project.SoQuy.Domain.Models.Business;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Domain.Managers.Base
{
    internal sealed class ImageUploadManager(ILazyloadProvider lazyloadProvider) : ManagerBase<ImageUploadManager>(lazyloadProvider), IImageUploadManager
    {
        // Đủ dài để nhận diện cả WebP ("RIFF" + 4 byte dung lượng + "WEBP")
        private const int HeaderLength = 12;

        private IStorageConfig StorageConfig => _lazyloadProvider.LazyGetRequiredService<IStorageConfig>();

        public Task<string> ValidateUploadAsync(ImageUploadFile? file, CancellationToken cancellationToken = default) =>
            ValidateUploadAsync(file, StorageConfig.MaxFileSizeBytes, cancellationToken);

        public async Task<string> ValidateUploadAsync(ImageUploadFile? file, long maxSizeBytes, CancellationToken cancellationToken = default)
        {
            if (file is null)
                throw new BusinessException(ErrorCode.ImageEmpty, ErrorMessage.ImageEmpty);

            if (file.SizeBytes > maxSizeBytes)
                throw new BusinessException(ErrorCode.ImageTooLarge, string.Format(ErrorMessage.ImageTooLarge, file.FileName, maxSizeBytes / (1024 * 1024)));

            var contentType = await DetectContentTypeAsync(file.Content, cancellationToken);
            if (contentType == null || !StorageConfig.AllowedContentTypes.Contains(contentType, StringComparer.OrdinalIgnoreCase))
                throw new BusinessException(ErrorCode.ImageInvalidFormat, string.Format(ErrorMessage.ImageInvalidFormat, file.FileName));

            return contentType;
        }

        /// <summary>
        /// Nhận diện định dạng bằng chữ ký đầu tệp, rồi tua stream về đầu để ghi.
        /// </summary>
        private static async Task<string?> DetectContentTypeAsync(Stream content, CancellationToken cancellationToken)
        {
            if (!content.CanSeek)
                return null;

            var header = new byte[HeaderLength];
            content.Position = 0;
            var read = await content.ReadAtLeastAsync(header, HeaderLength, throwOnEndOfStream: false, cancellationToken);
            content.Position = 0;

            if (read >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
                return "image/jpeg";

            if (read >= 8 && header.AsSpan(0, 8).SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }))
                return "image/png";

            if (read >= 12 && header.AsSpan(0, 4).SequenceEqual("RIFF"u8) && header.AsSpan(8, 4).SequenceEqual("WEBP"u8))
                return "image/webp";

            return null;
        }
    }
}
