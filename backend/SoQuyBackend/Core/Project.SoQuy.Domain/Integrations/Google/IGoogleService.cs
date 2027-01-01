using Project.SoQuy.Domain.Models.Integrations;
using Project.SoQuy.Domain.Models.Integrations.Google;

namespace Project.SoQuy.Domain.Integrations.Google
{
    /// <summary>
    /// Tích hợp đăng nhập Google: kiểm ID token app nhận được từ Google, đổi mã ủy quyền và ngắt quyền khi xóa tài khoản
    /// </summary>
    public interface IGoogleService
    {
        /// <summary>
        /// Kiểm ID token: chữ ký bằng khoá công khai Google, <c>iss</c>, <c>aud</c> thuộc <c>GoogleConfig:ClientIds</c>, còn hạn.
        /// Token sai → <c>null</c>, không ném lỗi.
        /// </summary>
        /// <param name="idToken">ID token Google trả cho app</param>
        /// <param name="cancellationToken">Tín hiệu hủy yêu cầu</param>
        /// <returns>Thông tin người dùng nếu token hợp lệ, ngược lại <c>null</c></returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">1025 (HTTP 503) khi không lấy được khoá công khai</exception>
        Task<GoogleUserInfo?> ValidateIdTokenAsync(string idToken, CancellationToken cancellationToken = default);

        /// <summary>
        /// Đổi mã ủy quyền dùng một lần bằng web client (<c>GoogleConfig:ClientIds</c> đầu tiên), rồi kiểm ID token nhận được như
        /// <see cref="ValidateIdTokenAsync"/>. Mã sai, hết hạn hoặc đã dùng → <c>null</c>. Không ghi mã và token vào log.
        /// </summary>
        /// <param name="code"><c>serverAuthCode</c> của app, hoặc <c>code</c> của trang web</param>
        /// <param name="redirectUri">Rỗng cho mã lấy từ app; origin của trang cho mã lấy bằng popup trên web</param>
        /// <param name="cancellationToken">Tín hiệu hủy yêu cầu</param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">
        /// 1025 (HTTP 503) khi lỗi mạng, quá 10 giây, Google lỗi hoặc máy chủ thiếu <c>ClientSecret</c>
        /// </exception>
        Task<ProviderGrant?> ExchangeCodeAsync(string code, string redirectUri, CancellationToken cancellationToken = default);

        /// <summary>
        /// Ngắt quyền của ứng dụng bằng token đã giữ. Token đã mất hiệu lực từ trước cũng là xong, nên gọi lại được.
        /// </summary>
        /// <param name="token">Refresh token</param>
        /// <param name="cancellationToken">Tín hiệu hủy yêu cầu</param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">1025 (HTTP 503) khi chưa ngắt được</exception>
        Task RevokeTokenAsync(string token, CancellationToken cancellationToken = default);
    }
}
