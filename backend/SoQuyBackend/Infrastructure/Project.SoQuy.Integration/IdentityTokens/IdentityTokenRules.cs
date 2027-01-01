namespace Project.SoQuy.Integration.IdentityTokens
{
    /// <summary>
    /// Điều kiện một ID token phải đạt, khác nhau theo nhà cung cấp
    /// </summary>
    /// <param name="Provider">Tên nhà cung cấp, chỉ để ghi log</param>
    /// <param name="KeysUrl">Địa chỉ lấy khoá công khai</param>
    /// <param name="Issuers">Các <c>iss</c> được chấp nhận</param>
    /// <param name="Audiences">Các <c>aud</c> được chấp nhận; rỗng → từ chối mọi token</param>
    /// <param name="KeysLifetime">Thời gian lưu khoá trong bộ nhớ</param>
    /// <param name="ClockSkew">Sai lệch đồng hồ cho phép</param>
    public sealed record IdentityTokenRules(
        string Provider,
        string KeysUrl,
        IReadOnlyCollection<string> Issuers,
        IReadOnlyCollection<string> Audiences,
        TimeSpan KeysLifetime,
        TimeSpan ClockSkew);
}
