namespace Project.SoQuy.Domain.Share.Enums.Funds
{
    /// <summary>
    /// Vì sao quỹ không xóa được. Chỉ nói về trạng thái quỹ, không nói về quyền của người gọi
    /// </summary>
    public enum FundDeleteBlockReason
    {
        /// <summary>Xóa được</summary>
        None = 0,

        /// <summary>Đã từng có giao dịch</summary>
        HasTransactions = 1,

        /// <summary>Còn người khác đang có tài khoản trong quỹ</summary>
        HasOtherMembers = 2
    }
}
