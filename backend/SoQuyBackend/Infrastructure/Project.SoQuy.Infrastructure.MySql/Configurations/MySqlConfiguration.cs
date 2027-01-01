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
        /// Đăng ký cấu hình sử dụng Identity với MySQL, bao gồm DbContext và các tùy chỉnh về password, user, v.v.
        /// </summary>
        /// <param name="services"></param>
        /// <param name="configuration"></param>
        public static void AddMySqlIdentity(this IServiceCollection services)
        {
            // 2. Đăng ký Identity
            services.AddIdentity<UserEntity, IdentityRole<Guid>>(options =>
            {
                options.Password.RequireDigit = true;
                options.Password.RequiredLength = 6;
                options.Password.RequireNonAlphanumeric = false;
                options.Password.RequireUppercase = true;
                options.Password.RequireLowercase = true;
                options.User.RequireUniqueEmail = true;
            })
            .AddEntityFrameworkStores<SoQuyDbContext>()
            .AddDefaultTokenProviders();
        }
    }
}
