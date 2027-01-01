using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Project.SoQuy.Domain.Entities.AccountDeletions;

namespace Project.SoQuy.Infrastructure.MySql.Configurations.AccountDeletions
{
    /// <summary>
    /// Không có khóa ngoại tới <c>AspNetUsers</c>: dòng yêu cầu phải còn sau khi tài khoản bị xóa
    /// </summary>
    internal sealed class AccountDeletionRequestEntityConfiguration : IEntityTypeConfiguration<AccountDeletionRequestEntity>
    {
        public void Configure(EntityTypeBuilder<AccountDeletionRequestEntity> builder)
        {
            builder.ToTable("AccountDeletionRequests");

            builder.HasKey(x => x.Id);

            // 1 = AccountDeletionStatus.Pending. MySQL không có index lọc; UNIQUE cho nhiều NULL nên cột sinh này thay được
            builder.Property(x => x.PendingUserId)
                .HasComputedColumnSql("IF(`Status` = 1, `UserId`, NULL)", stored: true);

            builder.Property(x => x.Status)
                .IsRequired();

            builder.Property(x => x.Source)
                .IsRequired();

            builder.Property(x => x.RequestedAt)
                .IsRequired();

            builder.Property(x => x.ScheduledDeletionAt)
                .IsRequired();

            builder.Property(x => x.AttemptCount)
                .IsRequired();

            builder.Property(x => x.FailedSteps)
                .IsRequired();

            builder.HasIndex(x => x.UserId);

            // Mỗi tài khoản có tối đa một yêu cầu đang chờ
            builder.HasIndex(x => x.PendingUserId)
                .IsUnique();

            // Tác vụ nền hỏi "yêu cầu nào tới giờ" mỗi phút
            builder.HasIndex(x => new { x.Status, x.NextAttemptAt });

            builder.HasQueryFilter(x => !x.IsDeleted);
        }
    }
}
