namespace Project.SoQuy.Application.Tests.Integrations
{
    /// <summary>
    /// Các lớp test kiểm ID token dùng chung bộ nhớ khoá (static) → chạy lần lượt, không song song
    /// </summary>
    [CollectionDefinition(Name)]
    public class IdentityTokenCollection
    {
        public const string Name = "IdentityTokens";
    }
}
