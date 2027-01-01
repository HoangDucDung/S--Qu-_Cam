using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Project.SoQuy.Domain.Entities.AccountDeletions;
using Project.SoQuy.Domain.Share.Constants.AccountDeletions;

namespace Project.SoQuy.Infrastructure.MySql.Configurations.AccountDeletions
{
    /// <summary>
    /// Không có khóa ngoại tới <c>AspNetUsers</c>: token ngắt quyền phải còn sau khi tài khoản bị xóa
    /// </summary>
    internal sealed class AccountDeletionVerificationEntityConfiguration : IEntityTypeConfiguration<AccountDeletionVerificationEntity>
    {
        public void Configure(EntityTypeBuilder<AccountDeletionVerificationEntity> builder)
        {
            builder.ToTable("AccountDeletionVerifications");

            builder.HasKey(x => x.Id);

            builder.Property(x => x.UserId)
                .IsRequired();

            builder.Property(x => x.TokenHash)
                .IsRequired()
                .HasMaxLength(AccountDeletionConstants.TokenHashLength)
                .IsFixedLength();

            builder.Property(x => x.Source)
                .IsRequired();

            builder.Property(x => x.Provider)
                .IsRequired();

            builder.Property(x => x.ClientId)
                .IsRequired()
                .HasMaxLength(AccountDeletionConstants.ClientIdMaxLength);

            builder.Property(x => x.ProviderToken)
                .HasColumnType("text");

            builder.Property(x => x.ExpiresAt)
                .IsRequired();

            builder.HasIndex(x => x.TokenHash)
                .IsUnique();

            // Dọn lần xác nhận hết hạn
            builder.HasIndex(x => x.ExpiresAt);

            // Gỡ sạch danh tính khi hoàn tất, không quét cả bảng
            builder.HasIndex(x => x.UserId);

            builder.HasOne<AccountDeletionRequestEntity>()
                .WithMany()
                .HasForeignKey(x => x.RequestId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasQueryFilter(x => !x.IsDeleted);
        }
    }
}
