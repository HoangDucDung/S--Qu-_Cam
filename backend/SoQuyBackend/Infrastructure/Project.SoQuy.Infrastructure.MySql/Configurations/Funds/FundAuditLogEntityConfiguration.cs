using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Models.Funds;

namespace Project.SoQuy.Infrastructure.MySql.Configurations.Funds
{
    internal sealed class FundAuditLogEntityConfiguration : IEntityTypeConfiguration<FundAuditLogEntity>
    {
        // Khóa JSON viết thường (field, old, new); giữ nguyên chữ tiếng Việt để đọc được ngay trong DB
        private static readonly JsonSerializerOptions _jsonOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
        };

        public void Configure(EntityTypeBuilder<FundAuditLogEntity> builder)
        {
            builder.ToTable("FundAuditLogs");

            builder.HasKey(x => x.Id);

            builder.Property(x => x.Id)
                .ValueGeneratedOnAdd();

            builder.Property(x => x.Action)
                .IsRequired();

            builder.Property(x => x.Changes)
                .IsRequired()
                .HasColumnType("json")
                .HasConversion(
                    changes => JsonSerializer.Serialize(changes, _jsonOptions),
                    json => JsonSerializer.Deserialize<List<FundChange>>(json, _jsonOptions) ?? new List<FundChange>(),
                    new ValueComparer<List<FundChange>>(
                        (a, b) => a == b || (a != null && b != null && a.SequenceEqual(b)),
                        changes => changes.Aggregate(0, (hash, change) => HashCode.Combine(hash, change.GetHashCode())),
                        changes => changes.ToList()));

            builder.Property(x => x.CreatedAt)
                .IsRequired();

            // Đọc nhật ký của một quỹ theo thứ tự ghi
            builder.HasIndex(x => new { x.FundId, x.Id });

            builder.HasOne<FundEntity>()
                .WithMany()
                .HasForeignKey(x => x.FundId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasOne<FundMemberEntity>()
                .WithMany()
                .HasForeignKey(x => x.ActorMemberId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}
