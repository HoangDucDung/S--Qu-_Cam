using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Domain.Share.Constants.Storage;

namespace Project.SoQuy.Infrastructure.MySql.Configurations.Auths
{
    /// <summary>
    /// Phần bổ sung của bảng AspNetUsers (Identity cấu hình phần còn lại): khoá tệp ảnh đại diện tự tải lên, phiên bản điều khoản
    /// đã đồng ý, email duy nhất
    /// </summary>
    internal sealed class UserEntityConfiguration : IEntityTypeConfiguration<UserEntity>
    {
        public void Configure(EntityTypeBuilder<UserEntity> builder)
        {
            builder.Property(u => u.AvatarStoredFileName).HasMaxLength(StorageConstants.StoredFileNameMaxLength);

            // Một email chỉ thuộc một tài khoản; tài khoản không có email để NULL (MySQL cho nhiều NULL). Tên index của Identity.
            builder.HasIndex(u => u.NormalizedEmail).HasDatabaseName("EmailIndex").IsUnique();

            // Phiên bản văn bản pháp lý đã đồng ý
            builder.Property(u => u.LegalAcceptedVersion).HasMaxLength(LegalConstants.VersionMaxLength).IsUnicode(false);
        }
    }
}
