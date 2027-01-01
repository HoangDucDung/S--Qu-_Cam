using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Project.SoQuy.Domain.Entities.Funds;

namespace Project.SoQuy.Infrastructure.MySql.Configurations.Funds
{
    internal sealed class FundOwnerTransferEntityConfiguration : IEntityTypeConfiguration<FundOwnerTransferEntity>
    {
        public void Configure(EntityTypeBuilder<FundOwnerTransferEntity> builder)
        {
            builder.ToTable("FundOwnerTransfers");

            builder.HasKey(x => x.Id);

            builder.Property(x => x.TransferredAt)
                .IsRequired();

            // Thông báo chưa xem của một chủ quỹ mới
            builder.HasIndex(x => new { x.ToMemberId, x.SeenAt });

            builder.HasOne<FundEntity>()
                .WithMany()
                .HasForeignKey(x => x.FundId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasOne<FundMemberEntity>()
                .WithMany()
                .HasForeignKey(x => x.FromMemberId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasOne<FundMemberEntity>()
                .WithMany()
                .HasForeignKey(x => x.ToMemberId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasQueryFilter(x => !x.IsDeleted);
        }
    }
}
