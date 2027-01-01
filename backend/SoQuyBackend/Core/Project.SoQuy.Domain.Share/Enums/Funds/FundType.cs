namespace Project.SoQuy.Domain.Share.Enums.Funds
{
    /// <summary>
    /// Loại quỹ. Biểu tượng và màu nền do app suy ra từ giá trị này, không lưu
    /// </summary>
    public enum FundType
    {
        /// <summary>Du lịch</summary>
        Travel = 1,

        /// <summary>Câu lạc bộ</summary>
        Club = 2,

        /// <summary>Gia đình</summary>
        Family = 3,

        /// <summary>Lớp</summary>
        Class = 4,

        /// <summary>Khác — người dùng tự đặt được tên loại</summary>
        Other = 5
    }
}
