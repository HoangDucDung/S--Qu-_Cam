using Project.SoQuy.Domain.Models.Business;

namespace Project.SoQuy.Domain.Managers.Base
{
    /// <summary>
    /// Kiểm tra ảnh người dùng tải lên (ảnh đại diện, ảnh đính kèm nghiệp vụ…) trước khi ghi vào kho tệp.
    /// </summary>
    public interface IImageUploadManager
    {
        /// <summary>
        /// Kiểm tra dung lượng và định dạng của một ảnh. Định dạng xác định bằng chữ ký tệp (magic number), không tin
        /// phần mở rộng do client gửi. Không ghi dữ liệu; stream được tua về đầu sau khi đọc. Giới hạn: <c>StorageConfig:MaxFileSizeBytes</c>.
        /// </summary>
        /// <param name="file">Tệp gửi lên — null khi client không gửi tệp</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>Content type thật của tệp</returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3011 không có tệp; 3007 quá dung lượng; 3006 sai định dạng.</exception>
        Task<string> ValidateUploadAsync(ImageUploadFile? file, CancellationToken cancellationToken = default);

        /// <summary>
        /// Như <see cref="ValidateUploadAsync(ImageUploadFile?, CancellationToken)"/> nhưng với giới hạn dung lượng riêng
        /// </summary>
        /// <param name="file">Tệp gửi lên — null khi client không gửi tệp</param>
        /// <param name="maxSizeBytes">Dung lượng tối đa (byte)</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>Content type thật của tệp</returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3011 không có tệp; 3007 quá dung lượng; 3006 sai định dạng.</exception>
        Task<string> ValidateUploadAsync(ImageUploadFile? file, long maxSizeBytes, CancellationToken cancellationToken = default);
    }
}
