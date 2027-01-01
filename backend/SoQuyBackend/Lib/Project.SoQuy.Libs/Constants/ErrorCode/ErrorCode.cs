namespace Project.SoQuy.Libs.Constants.ErrorCode
{
    public partial class ErrorCode
    {
        /// <summary>
        /// Không tìm thấy section cấu hình trong file cấu hình (appsettings.json hoặc tương tự).
        /// </summary>
        public const int ConfigSectionNotFound = 100;

        /// <summary>
        /// Giá trị rỗng
        /// </summary>

        public const int ContentIsEmpty = 101;

        /// <summary>
        /// Không có chuỗi kết nối trong cấu hình DB
        /// </summary>
        public const int ConnectionStringEmpty = 102;

        /// <summary>
        /// Không tìm cấu hình database
        /// </summary>
        public const int DatabaseNotFound = 103;

        /// <summary>
        /// Không thể đổi shard khi context hiện tại đang có transaction mở
        /// </summary>
        public const int TernantSwitchTransactionOpen = 104;

        /// <summary>
        /// Không thể đổi shard khi context hiện tại còn thay đổi chưa lưu
        /// </summary>
        public const int TernantSwitchPendingChanges = 105;
    }
}
