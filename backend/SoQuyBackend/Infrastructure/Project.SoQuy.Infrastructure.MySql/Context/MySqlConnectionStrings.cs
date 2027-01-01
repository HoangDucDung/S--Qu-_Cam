using MySql.Data.MySqlClient;

namespace Project.SoQuy.Infrastructure.MySql.Context
{
    /// <summary>
    /// Chuẩn hoá chuỗi kết nối MySQL trước khi đưa cho EF Core.
    /// </summary>
    public static class MySqlConnectionStrings
    {
        /// <summary>Bộ mã bắt buộc của phiên kết nối — khớp bộ mã của database (docker-compose.yml).</summary>
        public const string CharSet = "utf8mb4";

        /// <summary>
        /// Ép bộ mã phiên kết nối là <c>utf8mb4</c>. Thiếu <c>CharSet</c>, MySql.Data mở phiên với
        /// <c>character_set_client = latin1</c> → chữ tiếng Việt ngoài latin1 bị lưu thành "?" (VD "Hồ" → "H?") và mất hẳn.
        /// Chuỗi đã có <c>CharSet</c> khác cũng bị ghi đè. Chuỗi rỗng / null → trả chuỗi rỗng.
        /// </summary>
        public static string WithUtf8mb4(string? connectionString)
        {
            if (string.IsNullOrWhiteSpace(connectionString))
            {
                return string.Empty;
            }

            var builder = new MySqlConnectionStringBuilder(connectionString) { CharacterSet = CharSet };
            return builder.ConnectionString;
        }
    }
}
