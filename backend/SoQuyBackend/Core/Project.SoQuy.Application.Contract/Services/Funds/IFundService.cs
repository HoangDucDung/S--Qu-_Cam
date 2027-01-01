using Project.SoQuy.Application.Contract.DTOs.Funds;

namespace Project.SoQuy.Application.Contract.Services.Funds
{
    /// <summary>
    /// Quỹ của người đang đăng nhập. Người ngoài quỹ luôn nhận 3132 như khi quỹ không tồn tại
    /// </summary>
    public interface IFundService
    {
        /// <summary>
        /// Tạo quỹ: lưu quỹ, chủ quỹ là thành viên đầu tiên và nhật ký trong MỘT commit. Gửi lại cùng <c>RequestId</c> → trả quỹ đã tạo,
        /// không ghi đè, không thêm gì.
        /// </summary>
        /// <param name="userId">Người đang đăng nhập (từ token), thành chủ quỹ</param>
        /// <param name="input">Thông tin quỹ</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Quỹ, kèm việc vừa tạo hay đã có từ trước</returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">1003 — tài khoản không còn</exception>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3137 (HTTP 409) — mã yêu cầu đã dùng cho quỹ đã xóa hoặc của người khác</exception>
        Task<CreateFundResultDto> CreateAsync(Guid userId, CreateFundDto input, CancellationToken cancellationToken = default);

        /// <summary>
        /// Các quỹ đang tham gia, mới tham gia trước. Chưa có quỹ nào → danh sách rỗng
        /// </summary>
        /// <param name="userId">Người đang đăng nhập (từ token)</param>
        /// <param name="cancellationToken"></param>
        Task<IReadOnlyList<FundSummaryDto>> GetMineAsync(Guid userId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Chi tiết một quỹ, mọi thành viên xem được
        /// </summary>
        /// <param name="userId">Người đang đăng nhập (từ token)</param>
        /// <param name="fundId">Quỹ</param>
        /// <param name="cancellationToken"></param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3132 (HTTP 404) — không thấy quỹ hoặc không phải thành viên</exception>
        Task<FundDetailDto> GetDetailAsync(Guid userId, Guid fundId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Chủ quỹ sửa tên, loại, mô tả và quy tắc duyệt. Khóa dòng quỹ rồi mới kiểm, lưu kèm một dòng nhật ký gồm đúng các trường đã đổi.
        /// Không đổi gì → không ghi gì. Có lỗi → không lưu trường nào.
        /// </summary>
        /// <param name="userId">Người đang đăng nhập (từ token)</param>
        /// <param name="fundId">Quỹ</param>
        /// <param name="input">Toàn bộ thông tin mới</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Chi tiết quỹ sau khi lưu</returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3132 (404) không thấy quỹ · 3133 (403) không phải chủ quỹ · 3134 (409) đổi loại khi đã có giao dịch</exception>
        Task<FundDetailDto> UpdateAsync(Guid userId, Guid fundId, UpdateFundDto input, CancellationToken cancellationToken = default);

        /// <summary>
        /// Chủ quỹ đặt hoặc thay ảnh: kiểm quyền → kiểm tệp theo nội dung thật (JPEG / PNG / WebP, ≤ <c>StorageConfig:MaxFundImageSizeBytes</c>)
        /// → ghi vào <c>funds/&lt;fundId&gt;/</c> → khóa dòng quỹ, kiểm quyền LẠI, lưu kèm nhật ký → xóa tệp cũ (lỗi chỉ ghi log).
        /// Lưu lỗi → xóa tệp vừa ghi, ảnh cũ giữ nguyên.
        /// </summary>
        /// <param name="userId">Người đang đăng nhập (từ token)</param>
        /// <param name="fundId">Quỹ</param>
        /// <param name="file">Tệp ảnh; không có tệp → 3011</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Chi tiết quỹ sau khi lưu</returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3132 (404) không thấy quỹ · 3133 (403) không phải chủ quỹ · 3011 không có tệp · 3006 sai định dạng · 3007 quá dung lượng</exception>
        Task<FundDetailDto> SetImageAsync(Guid userId, Guid fundId, FundImageUploadDto file, CancellationToken cancellationToken = default);

        /// <summary>
        /// Chủ quỹ gỡ ảnh: lưu kèm nhật ký rồi mới xóa tệp (lỗi chỉ ghi log). Quỹ vốn không có ảnh → không ghi gì
        /// </summary>
        /// <param name="userId">Người đang đăng nhập (từ token)</param>
        /// <param name="fundId">Quỹ</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Chi tiết quỹ sau khi lưu, không còn ảnh</returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3132 (404) không thấy quỹ · 3133 (403) không phải chủ quỹ</exception>
        Task<FundDetailDto> RemoveImageAsync(Guid userId, Guid fundId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Chủ quỹ xóa quỹ tạo nhầm: khóa dòng quỹ rồi mới kiểm, xóa MỀM quỹ cùng thành viên kèm nhật ký trong một commit. Tệp ảnh giữ lại
        /// tới khi chủ quỹ xóa tài khoản.
        /// </summary>
        /// <param name="userId">Người đang đăng nhập (từ token)</param>
        /// <param name="fundId">Quỹ</param>
        /// <param name="cancellationToken"></param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3132 (404) không thấy quỹ · 3133 (403) không phải chủ quỹ · 3135 (409) đã từng có giao dịch · 3136 (409) còn người khác đang có tài khoản</exception>
        Task DeleteAsync(Guid userId, Guid fundId, CancellationToken cancellationToken = default);
    }
}
