using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Domain.Share.Constants.Storage;

namespace Project.SoQuy.Infrastructure.MySql.Configurations.Auths
{
    /// <summary>
    /// Cột bổ sung của bảng AspNetUsers (Identity cấu hình phần còn lại): khoá tệp ảnh đại diện tự tải lên, phiên bản điều khoản đã đồng ý
    /// </summary>
    internal sealed class UserEntityConfiguration : IEntityTypeConfiguration<UserEntity>
    {
        public void Configure(EntityTypeBuilder<UserEntity> builder)
        {
            builder.Property(u => u.AvatarStoredFileName).HasMaxLength(StorageConstants.StoredFileNameMaxLength);

            // Phiên bản văn bản pháp lý đã đồng ý
            builder.Property(u => u.LegalAcceptedVersion).HasMaxLength(LegalConstants.VersionMaxLength).IsUnicode(false);
        }
    }
}
