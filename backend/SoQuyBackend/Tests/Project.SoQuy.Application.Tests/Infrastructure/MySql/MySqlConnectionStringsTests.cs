using Project.SoQuy.Infrastructure.MySql.Context;

namespace Project.SoQuy.Application.Tests.Infrastructure.MySql
{
    /// <summary>
    /// Chuỗi kết nối luôn mang CharSet=utf8mb4 — thiếu nó tiếng Việt bị lưu thành "?" ("Hồ" → "H?").
    /// </summary>
    public class MySqlConnectionStringsTests
    {
        [Fact]
        public void WithUtf8mb4_ThieuCharSet_ThemUtf8mb4()
        {
            var result = MySqlConnectionStrings.WithUtf8mb4("Server=localhost;Port=3306;Database=SoQuyApp;User=soquy;Password=x;");

            Assert.Contains("characterset=utf8mb4", result, StringComparison.OrdinalIgnoreCase);
            Assert.Contains("database=SoQuyApp", result, StringComparison.OrdinalIgnoreCase);
        }

        [Fact]
        public void WithUtf8mb4_CharSetKhac_GhiDeThanhUtf8mb4()
        {
            var result = MySqlConnectionStrings.WithUtf8mb4("Server=localhost;Database=SoQuyApp;CharSet=latin1;");

            Assert.Contains("characterset=utf8mb4", result, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("latin1", result, StringComparison.OrdinalIgnoreCase);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void WithUtf8mb4_Rong_TraChuoiRong(string? connectionString)
        {
            Assert.Equal(string.Empty, MySqlConnectionStrings.WithUtf8mb4(connectionString));
        }
    }
}
