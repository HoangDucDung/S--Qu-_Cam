using System.IdentityModel.Tokens.Jwt;

namespace Project.SoQuy.Integration.IdentityTokens
{
    /// <summary>
    /// Đọc claim của ID token đã kiểm
    /// </summary>
    public static class IdentityTokenExtensions
    {
        /// <summary>Giá trị claim, <c>null</c> khi không có</summary>
        public static string? ClaimValue(this JwtSecurityToken token, string type) =>
            token.Claims.FirstOrDefault(c => c.Type == type)?.Value;

        /// <summary>Claim đúng / sai — nhà cung cấp lúc gửi chuỗi "true", lúc gửi bool</summary>
        public static bool ClaimIsTrue(this JwtSecurityToken token, string type) =>
            string.Equals(token.ClaimValue(type), "true", StringComparison.OrdinalIgnoreCase);
    }
}
