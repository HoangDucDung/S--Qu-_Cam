using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Project.SoQuy.Infrastructure.MySql.Context
{
    /// <summary>
    /// Entity Framework Core Tools gọi factory này lúc design-time (<c>dotnet ef migrations add</c>) để tạo DbContext mà
    /// không cần khởi chạy Program.cs của API (API đang chạy thì khoá thư mục bin). Sinh migration KHÔNG kết nối MySQL nên
    /// chuỗi kết nối ở đây không cần mật khẩu; áp migration thật dùng chuỗi trong Config/connection.json
    /// (Auth API tự <c>Migrate()</c> lúc khởi động).
    /// </summary>
    public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<SoQuyDbContext>
    {
        public SoQuyDbContext CreateDbContext(string[] args)
        {
            var optionsBuilder = new DbContextOptionsBuilder<SoQuyDbContext>();
            optionsBuilder.UseMySQL(MySqlConnectionStrings.WithUtf8mb4("Server=localhost;Port=3307;Database=SoQuyApp;User=soquy;"));
            return new SoQuyDbContext(optionsBuilder.Options);
        }
    }
}
