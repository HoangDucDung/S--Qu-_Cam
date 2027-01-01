namespace Project.SoQuy.Domain.Models.Integrations
{
    /// <summary>
    /// Kết quả đổi mã ủy quyền: danh tính đã kiểm và thứ cần để ngắt quyền sau này
    /// </summary>
    /// <param name="Subject">Mã người dùng (<c>sub</c>) lấy từ ID token đã kiểm</param>
    /// <param name="ClientId"><c>client_id</c> đã dùng để đổi mã; thu hồi phải dùng đúng giá trị này</param>
    /// <param name="RefreshToken">Token dùng để ngắt quyền, <c>null</c> khi nhà cung cấp không trả. Không ghi vào log</param>
    public sealed record ProviderGrant(string Subject, string ClientId, string? RefreshToken);
}
