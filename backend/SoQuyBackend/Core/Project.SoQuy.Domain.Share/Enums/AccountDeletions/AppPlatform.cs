namespace Project.SoQuy.Domain.Share.Enums.AccountDeletions
{
    /// <summary>
    /// Nền tảng của app, quyết định <c>client_id</c> và <c>redirect_uri</c> khi đổi mã ủy quyền
    /// </summary>
    public enum AppPlatform
    {
        /// <summary>iOS</summary>
        Ios = 1,

        /// <summary>Android</summary>
        Android = 2
    }
}
