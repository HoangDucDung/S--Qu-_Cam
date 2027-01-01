using Project.SoQuy.Domain.Models.Integrations.Apple;

namespace Project.SoQuy.Domain.Integrations.Apple
{
    /// <summary>
    /// Tích hợp Sign in with Apple: kiểm identity token (JWT) app nhận được từ Apple
    /// </summary>
    public interface IAppleService
    {
        /// <summary>
        /// Đổi mã ủy quyền lấy token và chỉ thu hồi quyền đăng nhập Apple khi <c>sub</c> khớp với tài khoản liên kết.
        /// </summary>
        /// <param name="authorizationCode">Mã ủy quyền dùng một lần do Apple cấp.</param>
        /// <param name="expectedSubject">Định danh Apple đã lưu cho tài khoản cần xóa.</param>
        /// <param name="cancellationToken">Tín hiệu hủy yêu cầu.</param>
        /// <returns><c>true</c> khi Apple xác nhận thu hồi thành công.</returns>
        Task<bool> RevokeAsync(string authorizationCode, string expectedSubject, CancellationToken cancellationToken);

        /// <summary>
        /// Kiểm identity token: chữ ký bằng khoá công khai Apple (lấy từ <c>AppleConfig:KeysUrl</c>, có cache), <c>iss</c>,
        /// <c>aud</c> thuộc <c>AppleConfig:ClientIds</c>, còn hạn; nếu token có <c>nonce</c> thì SHA-256 (hex) của
        /// <paramref name="rawNonce"/> phải khớp. Không ném lỗi khi token sai — trả <c>null</c>.
        /// Không tải được khoá của Apple → <c>BusinessException</c> 503 / 1025.
        /// </summary>
        /// <param name="identityToken">Identity token Apple trả cho app</param>
        /// <param name="rawNonce">Nonce gốc app đã tạo (Apple nhận bản băm SHA-256 của nó); null nếu không dùng nonce</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Thông tin người dùng nếu token hợp lệ, ngược lại <c>null</c></returns>
        Task<AppleUserInfo?> ValidateIdentityTokenAsync(string identityToken, string? rawNonce, CancellationToken cancellationToken = default);
    }
}
