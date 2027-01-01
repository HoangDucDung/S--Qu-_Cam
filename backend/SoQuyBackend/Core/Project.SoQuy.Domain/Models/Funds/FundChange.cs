namespace Project.SoQuy.Domain.Models.Funds
{
    /// <summary>
    /// Một trường đã đổi, lưu trong nhật ký quỹ
    /// </summary>
    /// <param name="Field">Tên trường dạng camelCase như API: <c>name</c>, <c>type</c>, <c>requiresApproval</c>, <c>image</c>…</param>
    /// <param name="Old">Giá trị cũ, null khi trống</param>
    /// <param name="New">Giá trị mới, null khi trống</param>
    public sealed record FundChange(string Field, string? Old, string? New);
}
