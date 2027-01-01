namespace Project.SoQuy.Libs.Constants.ErrorMessage
{
    public partial class ErrorMessage
    {
        public const string ConfigSectionNotFound = "Không tìm thấy phần cấu hình.";


        public const string ContentIsEmpty = "Nội dung rỗng.";

        public const string ConnectionStringEmpty = "Không có chuỗi kết nối trong cấu hình DB.";

        public const string DatabaseNotFound = "Không tìm cấu hình database.";

        public const string TernantSwitchTransactionOpen = "Không thể đổi shard khi đang có transaction mở. Hãy commit/rollback trước.";

        public const string TernantSwitchPendingChanges = "Không thể đổi shard khi còn thay đổi chưa lưu. Hãy commit trước khi đổi shard.";
    }
}
