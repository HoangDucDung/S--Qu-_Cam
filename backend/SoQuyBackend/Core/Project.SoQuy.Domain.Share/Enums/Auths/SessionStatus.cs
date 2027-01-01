namespace Project.SoQuy.Domain.Share.Enums.Auths
{
    /// <summary>
    /// Kết quả kiểm phiên của một request có token
    /// </summary>
    public enum SessionStatus
    {
        /// <summary>Tài khoản bình thường và phiên còn hiệu lực</summary>
        Active = 1,

        /// <summary>Tài khoản bị khoá hoặc đã xoá</summary>
        Suspended = 2,

        /// <summary>Phiên đã đăng xuất hoặc bị thu hồi</summary>
        Revoked = 3,
    }
}
