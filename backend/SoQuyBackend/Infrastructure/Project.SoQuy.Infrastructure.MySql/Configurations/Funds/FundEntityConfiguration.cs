using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Share.Constants.Funds;
using Project.SoQuy.Domain.Share.Constants.Storage;

namespace Project.SoQuy.Infrastructure.MySql.Configurations.Funds
{
    internal sealed class FundEntityConfiguration : IEntityTypeConfiguration<FundEntity>
    {
        public void Configure(EntityTypeBuilder<FundEntity> builder)
        {
            builder.ToTable("Funds");

            builder.HasKey(x => x.Id);

            builder.Property(x => x.Name)
                .IsRequired()
                .HasMaxLength(FundFieldConstants.NameMaxLength);

            builder.Property(x => x.Type)
                .IsRequired();

            builder.Property(x => x.CustomTypeName)
                .HasMaxLength(FundFieldConstants.CustomTypeNameMaxLength);

            builder.Property(x => x.Description)
                .HasMaxLength(FundFieldConstants.DescriptionMaxLength);

            builder.Property(x => x.ImageStoredFileName)
                .HasMaxLength(StorageConstants.StoredFileNameMaxLength);

            // Mặc định true đặt ở entity, không đặt DEFAULT ở DB
            builder.Property(x => x.RequiresApproval)
                .IsRequired();

            // Tiền Việt không có phần lẻ
            builder.Property(x => x.Balance)
                .IsRequired()
                .HasPrecision(18, 0);

            // Một lần tạo ra đúng một quỹ. Gồm cả quỹ đã xóa mềm
            builder.HasIndex(x => x.CreateRequestId)
                .IsUnique();

            // RESTRICT: DB từ chối xóa tài khoản đang là chủ quỹ, nên không thể có quỹ thiếu chủ
            builder.HasOne<UserEntity>()
                .WithMany()
                .HasForeignKey(x => x.OwnerUserId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.HasQueryFilter(x => !x.IsDeleted);
        }
    }
}
