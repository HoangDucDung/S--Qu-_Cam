using Microsoft.IdentityModel.Tokens;

namespace Project.SoQuy.Integration.IdentityTokens
{
    /// <summary>
    /// Khoá công khai đã tải của một nhà cung cấp
    /// </summary>
    internal sealed class SigningKeyCache
    {
        /// <summary>Chỉ một yêu cầu tải khoá tại một thời điểm</summary>
        public SemaphoreSlim Lock { get; } = new(1, 1);

        /// <summary>Khoá đã tải — mỗi lần tải thay cả danh sách</summary>
        public IReadOnlyList<SecurityKey> Keys { get; set; } = [];

        /// <summary>Lần tải thành công gần nhất</summary>
        public DateTimeOffset FetchedAt { get; set; } = DateTimeOffset.MinValue;

        /// <summary>Có khoá <paramref name="kid"/> không; token không ghi <c>kid</c> → chỉ cần có khoá nào đó</summary>
        public bool Has(string? kid) => Keys.Count > 0 && (kid is null || Keys.Any(k => k.KeyId == kid));
    }
}
