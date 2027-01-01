using Project.SoQuy.Domain.Models.Integrations.Google;

namespace Project.SoQuy.Domain.Integrations.Google
{
    /// <summary>
    /// Tích hợp Google OAuth: kiểm id token của đăng nhập Google và lấy thông tin người dùng
    /// </summary>
    public interface IGoogleService
    {
        /// <summary>
        /// Lấy thôn tin người dùng từ Google bằng token
        /// </summary>
        /// <param name="token"></param>
        /// <param name="cancellationToken"></param>
        /// <returns></returns>
        Task<GoogleUserInfo?> GetGoogleUserInfoByTokenAsync(string token, CancellationToken cancellationToken = default);
    }
}
