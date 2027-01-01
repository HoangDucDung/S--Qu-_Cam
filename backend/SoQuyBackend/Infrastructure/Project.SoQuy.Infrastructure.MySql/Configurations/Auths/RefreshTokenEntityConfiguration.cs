using Project.SoQuy.Domain.Share.Constants.Auths;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Project.SoQuy.Domain.Entities.Auths;

namespace Project.SoQuy.Infrastructure.MySql.Configurations.Auths
{
    internal sealed class RefreshTokenEntityConfiguration : IEntityTypeConfiguration<RefreshTokenEntity>
    {
        public void Configure(EntityTypeBuilder<RefreshTokenEntity> builder)
        {
            builder.ToTable("RefreshTokens");

            builder.HasKey(x => x.Id);

            builder.Property(x => x.RefreshToken)
                .IsRequired()
                .HasMaxLength(UserFieldConstants.RefreshTokenMaxLength);

            builder.HasIndex(x => x.RefreshToken)
                .IsUnique();

            // Tra phiên ở mọi request có token và khi đăng xuất
            builder.HasIndex(x => x.SessionId);

            builder.Property(x => x.AccessToken)
                .IsRequired()
                .HasMaxLength(UserFieldConstants.AccessTokenMaxLength);

            builder.Property(x => x.ExpiresAt)
                .IsRequired();

            builder.Property(x => x.CreatedAt)
                .IsRequired();

            builder.Property(x => x.IsRevoked)
                .IsRequired()
                .HasDefaultValue(false);

            builder.Property(x => x.DeviceName)
                .HasMaxLength(UserFieldConstants.DeviceNameMaxLength);

            builder.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
