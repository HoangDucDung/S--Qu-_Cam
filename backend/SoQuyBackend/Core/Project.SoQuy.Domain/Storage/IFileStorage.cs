using Project.SoQuy.Domain.Share.Enums.Storage;

namespace Project.SoQuy.Domain.Storage
{
    /// <summary>
    /// Trừu tượng lưu trữ tệp. Không biết gì về HTTP — chỉ làm việc với stream và content type.
    /// Tệp được xếp theo khu (tính năng) rồi theo chủ sở hữu, là người dùng (ảnh đại diện) hoặc quỹ (ảnh quỹ):
    /// khoá tệp có dạng <c>&lt;khu&gt;/&lt;ownerId&gt;/&lt;guid&gt;.&lt;ext&gt;</c>.
    /// </summary>
    public interface IFileStorage
    {
        /// <summary>
        /// Tạo thư mục <c>&lt;khu&gt;/&lt;ownerId&gt;</c> nếu chưa có, RỒI mới ghi nội dung vào một tệp tên GUID mới sinh
        /// (phần mở rộng suy từ <paramref name="contentType"/>). Ghi lỗi giữa chừng → không để lại tệp dở.
        /// </summary>
        /// <param name="area">Khu lưu theo tính năng</param>
        /// <param name="ownerId">
        /// Chủ sở hữu tệp: mã người dùng lấy từ phiên đăng nhập, hoặc mã quỹ SAU khi máy chủ xác nhận người gọi là chủ quỹ
        /// </param>
        /// <param name="content">Nội dung tệp</param>
        /// <param name="contentType">Định dạng thật đã được kiểm tra (image/jpeg, image/png, image/webp)</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>Khoá tệp đã lưu <c>&lt;khu&gt;/&lt;ownerId&gt;/&lt;guid&gt;.&lt;ext&gt;</c> (lưu vào DB)</returns>
        Task<string> SaveAsync(StorageArea area, Guid ownerId, Stream content, string contentType, CancellationToken cancellationToken = default);

        /// <summary>
        /// Xoá tệp đã lưu (giữ thư mục của chủ sở hữu — dọn ở <see cref="DeleteOwnerAsync"/>). Không ném lỗi nếu tệp không tồn tại;
        /// khoá sai dạng / trỏ ra ngoài thư mục lưu trữ → <see cref="ArgumentException"/>.
        /// </summary>
        /// <param name="storedFileName">Khoá trả về từ <see cref="SaveAsync"/></param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task DeleteAsync(string storedFileName, CancellationToken cancellationToken = default);

        /// <summary>
        /// Xoá toàn bộ thư mục <c>&lt;khu&gt;/&lt;ownerId&gt;/</c> ở MỌI khu (dùng khi xoá tài khoản).
        /// Không ném lỗi nếu thư mục chưa có; không đụng tệp của chủ khác. Ảnh quỹ nằm theo mã quỹ nên phải gọi riêng cho từng quỹ bị xóa.
        /// </summary>
        /// <param name="ownerId">Người dùng hoặc quỹ bị xoá</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task DeleteOwnerAsync(Guid ownerId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Kiểm tra tệp đã lưu còn tồn tại không
        /// </summary>
        /// <param name="storedFileName">Khoá trả về từ <see cref="SaveAsync"/></param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task<bool> ExistsAsync(string storedFileName, CancellationToken cancellationToken = default);

        /// <summary>
        /// Lấy đường dẫn công khai (tương đối) để hiển thị tệp, VD <c>/media/avatars/&lt;userId&gt;/&lt;tệp&gt;</c>
        /// </summary>
        /// <param name="storedFileName">Khoá trả về từ <see cref="SaveAsync"/></param>
        string GetPublicUrl(string storedFileName);

        /// <summary>
        /// Mở tệp đã lưu để đọc. Null khi tệp không còn.
        /// </summary>
        /// <param name="storedFileName">Khoá trả về từ <see cref="SaveAsync"/></param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task<Stream?> OpenReadAsync(string storedFileName, CancellationToken cancellationToken = default);
    }
}
