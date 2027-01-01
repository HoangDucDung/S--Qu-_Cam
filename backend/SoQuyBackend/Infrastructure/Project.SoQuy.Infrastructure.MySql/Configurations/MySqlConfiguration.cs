using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Infrastructure.MySql.Context;

namespace Project.SoQuy.Infrastructure.MySql.Configurations
{
    public static class MySqlConfiguration
    {

        public static void AddMySqlConfiguration(this IServiceCollection services, IConfiguration configuration)
        {
            AddMySqlManagerConfiguration(services, configuration);
        }

        public static void AddMySqlManagerConfiguration(this IServiceCollection services, IConfiguration configuration)
        {
            // 1. Đăng ký DbContext với MySQL 8 (MySql.EntityFrameworkCore — bản chính thức của Oracle, hỗ trợ EF Core 10)
            // Luôn ép CharSet=utf8mb4: thiếu nó tiếng Việt bị lưu thành "?" (MySqlConnectionStrings.WithUtf8mb4)
            var connectionString = MySqlConnectionStrings.WithUtf8mb4(configuration.GetSection("ConnectionString:MySql").Value);
            services.AddDbContext<SoQuyDbContext>(options =>
                options.UseMySQL(connectionString));
        }

        /// <summary>
        /// Đăng ký Identity với MySQL. Không có đăng nhập bằng mật khẩu nên không cấu hình luật mật khẩu.
        /// </summary>
        /// <param name="services"></param>
        public static void AddMySqlIdentity(this IServiceCollection services)
        {
            // 2. Đăng ký Identity
            services.AddIdentity<UserEntity, IdentityRole<Guid>>(options =>
            {
                // true buộc phải có email, trong khi người dùng có thể không chia sẻ email. Tính duy nhất do UNIQUE EmailIndex giữ.
                options.User.RequireUniqueEmail = false;
            })
            .AddEntityFrameworkStores<SoQuyDbContext>()
            .AddDefaultTokenProviders();
        }
    }
}
