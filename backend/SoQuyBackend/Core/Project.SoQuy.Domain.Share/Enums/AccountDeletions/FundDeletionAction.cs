namespace Project.SoQuy.Domain.Share.Enums.AccountDeletions
{
    /// <summary>
    /// Việc phải làm với một quỹ khi chủ quỹ xóa tài khoản
    /// </summary>
    public enum FundDeletionAction
    {
        /// <summary>Còn người nhận được: phải chọn chủ quỹ mới</summary>
        Transfer = 1,

        /// <summary>Không còn ai nhận được: quỹ bị xóa theo</summary>
        Delete = 2
    }
}
