using System.IdentityModel.Tokens.Jwt;

namespace Project.SoQuy.Integration.IdentityTokens
{
    /// <summary>
    /// Kiểm ID token (JWT ký RS256) do Google / Apple cấp, dùng khoá công khai của nhà cung cấp
    /// </summary>
    public interface IIdentityTokenValidator
    {
        /// <summary>
        /// Kiểm chữ ký, <c>iss</c>, <c>aud</c>, hạn và có <c>sub</c>. Token sai → <c>null</c>, không ném lỗi, không ghi token vào log.
        /// Khoá công khai được lưu trong bộ nhớ; không tải được thì dùng khoá cũ nếu đúng <c>kid</c>.
        /// </summary>
        /// <param name="token">Chuỗi JWT app gửi lên</param>
        /// <param name="rules">Điều kiện theo nhà cung cấp</param>
        /// <param name="cancellationToken">Tín hiệu hủy yêu cầu</param>
        /// <returns>Token đã kiểm, hoặc <c>null</c></returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">
        /// 1025 (HTTP 503) khi không lấy được khoá công khai và cũng không có khoá cũ dùng được
        /// </exception>
        Task<JwtSecurityToken?> ValidateAsync(string token, IdentityTokenRules rules, CancellationToken cancellationToken = default);
    }
}
