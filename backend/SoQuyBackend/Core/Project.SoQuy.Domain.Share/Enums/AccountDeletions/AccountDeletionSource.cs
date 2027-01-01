namespace Project.SoQuy.Domain.Share.Enums.AccountDeletions
{
    /// <summary>
    /// Nơi gửi yêu cầu xóa tài khoản
    /// </summary>
    public enum AccountDeletionSource
    {
        /// <summary>Trong ứng dụng, khi đang đăng nhập</summary>
        App = 1,

        /// <summary>Trang web công khai</summary>
        Web = 2
    }
}
