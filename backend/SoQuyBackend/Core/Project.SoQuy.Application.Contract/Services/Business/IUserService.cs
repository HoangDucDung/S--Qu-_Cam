using Microsoft.AspNetCore.Mvc;
using Project.SoQuy.Application.Contract.DTOs.Business;

namespace Project.SoQuy.Application.Contract.Services.Business
{
    /// <summary>
    /// Thông tin hồ sơ của người dùng đang đăng nhập
    /// </summary>
    public interface IUserService
    {
        /// <summary>
        /// Lấy thông tin người dùng
        /// </summary>
        /// <param name="userId"></param>
        /// <param name="cancellationToken"></param>
        /// <returns></returns>
        Task<UserInfoDto> GetUserInfoAsync(Guid userId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Cập nhật thông tin chung (họ tên, số điện thoại) của người dùng đang đăng nhập
        /// </summary>
        /// <param name="userId">Người dùng đang đăng nhập</param>
        /// <param name="input">Họ tên + số điện thoại (rỗng = xoá số)</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Thông tin người dùng sau khi lưu</returns>
        Task<UserInfoDto> UpdateUserInfoAsync(Guid userId, UpdateUserInfoDto input, CancellationToken cancellationToken = default);

        /// <summary>
        /// Ghi nhận người dùng đồng ý văn bản pháp lý phiên bản hiện hành: lưu phiên bản + thời điểm theo giờ máy chủ.
        /// Gọi lại khi đã đồng ý → cập nhật thời điểm (không lỗi). Phiên bản khác hiện hành → 3131 (HTTP 409), không lưu;
        /// tài khoản không còn → 1003.
        /// </summary>
        /// <param name="userId">Người dùng đang đăng nhập (từ token)</param>
        /// <param name="dto">Phiên bản người dùng đang xem</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Thông tin người dùng sau khi lưu (có <c>LegalAcceptedVersion</c>)</returns>
        Task<UserInfoDto> AcceptLegalAsync(Guid userId, LegalAcceptanceDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Đổi ảnh đại diện của người đang đăng nhập: kiểm tra tệp theo nội dung thật (JPEG / PNG / WebP,
        /// ≤ <c>StorageConfig:MaxFileSizeBytes</c>) TRƯỚC khi ghi → lưu vào <c>avatars/&lt;userId&gt;/</c> → cập nhật hồ sơ
        /// (lỗi → xoá tệp vừa ghi, ảnh cũ giữ nguyên) → xoá tệp ảnh tự tải trước đó (lỗi chỉ ghi log; ảnh Google không
        /// phải tệp của máy chủ nên không xoá). Từ đây đăng nhập Google không ghi đè ảnh này.
        /// </summary>
        /// <param name="userId">Người dùng đang đăng nhập (từ JWT)</param>
        /// <param name="file">Tệp ảnh; không có tệp → 3011</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Thông tin người dùng sau khi đổi, <c>AvatarUrl</c> là đường dẫn tương đối <c>/media/avatars/…</c></returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">1003 — tài khoản không còn</exception>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3011 không có tệp · 3006 sai định dạng · 3007 quá dung lượng</exception>
        Task<UserInfoDto> UpdateAvatarAsync(Guid userId, AvatarUploadDto file, CancellationToken cancellationToken = default);

        /// <summary>
        /// Xoá HẲN tài khoản đang đăng nhập cùng toàn bộ dữ liệu (hồ sơ, dữ liệu nghiệp vụ, phiên
        /// đăng nhập) trong MỘT transaction; lỗi giữa chừng → rollback, không mất gì. Sau khi commit mới xoá tệp ảnh
        /// (VD ảnh đại diện) và cả thư mục <c>&lt;khu&gt;/&lt;userId&gt;/</c> — lỗi xoá tệp chỉ ghi log.
        /// Quỹ người đó làm chủ bị xóa theo cùng ảnh quỹ; ở quỹ của người khác thì giữ tên và gỡ tài khoản. Còn là chủ quỹ có người khác
        /// đang có tài khoản → từ chối, không xóa gì.
        /// Không khôi phục được.
        /// </summary>
        /// <param name="userId">Người dùng đang đăng nhập</param>
        /// <param name="cancellationToken"></param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">1003 — tài khoản không còn</exception>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3138 (HTTP 409) — còn là chủ quỹ có người khác tham gia</exception>
        Task<bool> DeleteAccountAsync(Guid userId, CancellationToken cancellationToken = default, string? appleAuthorizationCode = null);

        Task<bool> IsAppleLinkedAsync(Guid userId);
    }
}
