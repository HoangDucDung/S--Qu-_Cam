using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Entities.Auths;
using Project.SoQuy.Domain.Share.Constants.Auths;

namespace Project.SoQuy.Infrastructure.MySql.Context
{
    /// <summary>
    /// DbContext DUY NHẤT của hệ thống — gộp Identity/User, RefreshToken và toàn bộ dữ liệu nghiệp vụ về chung một database.
    /// </summary>
    public class SoQuyDbContext(DbContextOptions<SoQuyDbContext> options) : IdentityDbContext<UserEntity, IdentityRole<Guid>, Guid>(options)
    {
        public DbSet<RefreshTokenEntity> RefreshTokens { get; set; }

        protected override void OnModelCreating(ModelBuilder builder)
        {
            // Bắt buộc phải có dòng này để Identity cấu hình khóa chính/ngoại cho các bảng AspNet
            base.OnModelCreating(builder);

            // Mỗi entity một IEntityTypeConfiguration ở Configurations/<nhóm>/ (một file một type)
            builder.ApplyConfigurationsFromAssembly(typeof(SoQuyDbContext).Assembly);

            builder.Entity<IdentityRole<Guid>>().HasData(
                new IdentityRole<Guid>
                {
                    Id = Guid.Parse("b0b97f0a-6617-48f0-8c26-382a9d8d6dc6"),
                    Name = RoleConstants.Customer,
                    NormalizedName = RoleConstants.Customer.ToUpper(),
                    ConcurrencyStamp = "b0b97f0a-6617-48f0-8c26-382a9d8d6dc6"
                },
                new IdentityRole<Guid>
                {
                    Id = Guid.Parse("1a8f886f-2b4f-4d43-855f-864e43f11d19"),
                    Name = RoleConstants.Admin,
                    NormalizedName = RoleConstants.Admin.ToUpper(),
                    ConcurrencyStamp = "1a8f886f-2b4f-4d43-855f-864e43f11d19"
                }
            );
        }
    }
}
