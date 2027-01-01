using Project.SoQuy.Domain.Models.Integrations.Google;

namespace Project.SoQuy.Domain.Integrations.Google
{
    /// <summary>
    /// Tích hợp đăng nhập Google: kiểm ID token app nhận được từ Google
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
    }
}
