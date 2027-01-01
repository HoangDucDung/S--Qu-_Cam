using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Share.Constants.Funds;

namespace Project.SoQuy.Infrastructure.MySql.Configurations.Funds
{
    internal sealed class FundMemberEntityConfiguration : IEntityTypeConfiguration<FundMemberEntity>
    {
        public void Configure(EntityTypeBuilder<FundMemberEntity> builder)
        {
            builder.ToTable("FundMembers");

            builder.HasKey(x => x.Id);

            builder.Property(x => x.DisplayName)
                .IsRequired()
                .HasMaxLength(FundFieldConstants.MemberDisplayNameMaxLength);

            // Một tài khoản là một thành viên trong mỗi quỹ; MySQL cho nhiều NULL (thành viên không nối tài khoản)
            builder.HasIndex(x => new { x.FundId, x.UserId })
                .IsUnique();

            builder.HasOne<FundEntity>()
                .WithMany()
                .HasForeignKey(x => x.FundId)
                .OnDelete(DeleteBehavior.Cascade);

            // RESTRICT: xóa tài khoản phải chép lại tên và gỡ UserId trước
            builder.HasOne<UserEntity>()
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasQueryFilter(x => !x.IsDeleted);
        }
    }
}
