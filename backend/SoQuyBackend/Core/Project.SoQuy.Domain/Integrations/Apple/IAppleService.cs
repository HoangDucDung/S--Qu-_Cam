using Project.SoQuy.Domain.Models.Integrations;
using Project.SoQuy.Domain.Models.Integrations.Apple;

namespace Project.SoQuy.Domain.Integrations.Apple
{
    /// <summary>
    /// Tích hợp Sign in with Apple: kiểm identity token (JWT) app nhận được từ Apple, đổi mã ủy quyền và ngắt quyền khi xóa tài khoản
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

        /// <summary>
        /// Đổi mã ủy quyền dùng một lần, rồi kiểm identity token nhận được: như <see cref="ValidateIdentityTokenAsync"/>, và <c>aud</c> phải đúng
        /// <paramref name="clientId"/>. Mã sai, hết hạn, đã dùng hoặc sai nonce → <c>null</c>. Không ghi mã và token vào log.
        /// </summary>
        /// <param name="code"><c>authorizationCode</c> Apple cấp</param>
        /// <param name="clientId">Bundle ID cho mã lấy trên iOS, Services ID cho Android và web</param>
        /// <param name="redirectUri">Địa chỉ đã dùng khi xin mã, <c>null</c> cho mã lấy trên iOS</param>
        /// <param name="rawNonce">Nonce gốc nơi xin mã đã tạo; <c>null</c> nếu không dùng nonce</param>
        /// <param name="cancellationToken">Tín hiệu hủy yêu cầu</param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">
        /// 1025 (HTTP 503) khi lỗi mạng, quá 10 giây, Apple lỗi hoặc máy chủ thiếu / sai <c>TeamId</c>, <c>KeyId</c>, <c>PrivateKey</c>
        /// </exception>
        Task<ProviderGrant?> ExchangeCodeAsync(string code, string clientId, string? redirectUri, string? rawNonce, CancellationToken cancellationToken = default);

        /// <summary>
        /// Ngắt quyền của ứng dụng bằng token đã giữ. Token đã mất hiệu lực từ trước cũng là xong, nên gọi lại được.
        /// </summary>
        /// <param name="token">Refresh token</param>
        /// <param name="clientId">Đúng <c>client_id</c> đã dùng khi đổi mã</param>
        /// <param name="cancellationToken">Tín hiệu hủy yêu cầu</param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">1025 (HTTP 503) khi chưa ngắt được</exception>
        Task RevokeTokenAsync(string token, string clientId, CancellationToken cancellationToken = default);
    }
}
