using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations.Operations;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Entities.AccountDeletions;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Infrastructure.MySql.Migrations;

namespace Project.SoQuy.Application.Tests.Infrastructure.MySql
{
    /// <summary>
    /// Mô hình EF của ba bảng xóa tài khoản khớp data-model.md. Chỉ dựng mô hình, không mở kết nối
    /// </summary>
    public class AccountDeletionModelTests
    {
        private static readonly IModel Model = CreateModel();

        private static IModel CreateModel()
        {
            using var context = new SqlRecorder().CreateContext();
            return context.GetService<IDesignTimeModel>().Model;
        }

        private static IEntityType Entity<T>() => Model.FindEntityType(typeof(T))!;

        private static IEnumerable<string> Indexes<T>(bool unique) =>
            Entity<T>().GetIndexes().Where(i => i.IsUnique == unique).Select(i => string.Join(",", i.Properties.Select(p => p.Name))).Order(StringComparer.Ordinal);

        [Fact]
        public void MoiTaiKhoanMotYeuCauDangCho_BangCotSinhDuyNhat()
        {
            var column = Entity<AccountDeletionRequestEntity>().FindProperty(nameof(AccountDeletionRequestEntity.PendingUserId))!;

            Assert.Equal("IF(`Status` = 1, `UserId`, NULL)", column.GetComputedColumnSql());
            Assert.True(column.GetIsStored());
            Assert.Equal("char(36)", column.GetColumnType());
            Assert.True(column.IsNullable);
            Assert.Equal(["PendingUserId"], Indexes<AccountDeletionRequestEntity>(unique: true));
        }

        /// <summary>Provider MySQL bỏ qua <c>stored: true</c>, nên cột này phải do câu SQL viết tay trong migration tạo</summary>
        [Fact]
        public void Migration_TaoCotSinhDangStored_TruocKhoaDuyNhat()
        {
            var operations = new AddAccountDeletion().UpOperations.ToList();

            var column = operations.FindIndex(o => o is SqlOperation sql && sql.Sql.Contains("`PendingUserId` char(36) AS (IF(`Status` = 1, `UserId`, NULL)) STORED"));
            var index = operations.FindIndex(o => o is CreateIndexOperation { IsUnique: true } create && create.Columns.SequenceEqual(["PendingUserId"]));

            Assert.InRange(column, 0, index - 1);
            Assert.DoesNotContain(operations.OfType<CreateTableOperation>().SelectMany(t => t.Columns), c => c.Name == "PendingUserId");
        }

        [Fact]
        public void Index_DungChoTacVuNenVaDonDep()
        {
            Assert.Equal(["Status,NextAttemptAt", "UserId"], Indexes<AccountDeletionRequestEntity>(unique: false));
            Assert.Equal(["TokenHash"], Indexes<AccountDeletionVerificationEntity>(unique: true));
            Assert.Equal(["ExpiresAt", "RequestId", "UserId"], Indexes<AccountDeletionVerificationEntity>(unique: false));
            Assert.Contains("ToMemberId,SeenAt", Indexes<FundOwnerTransferEntity>(unique: false));
        }

        [Theory]
        [InlineData(typeof(AccountDeletionVerificationEntity), "RequestId", typeof(AccountDeletionRequestEntity))]
        [InlineData(typeof(FundOwnerTransferEntity), "FundId", typeof(FundEntity))]
        [InlineData(typeof(FundOwnerTransferEntity), "FromMemberId", typeof(FundMemberEntity))]
        [InlineData(typeof(FundOwnerTransferEntity), "ToMemberId", typeof(FundMemberEntity))]
        public void KhoaNgoai_DeuCascade(Type entity, string property, Type principal)
        {
            var foreignKey = Assert.Single(Model.FindEntityType(entity)!.GetForeignKeys(), fk => fk.Properties.Single().Name == property);

            Assert.Equal(principal, foreignKey.PrincipalEntityType.ClrType);
            Assert.Equal(DeleteBehavior.Cascade, foreignKey.DeleteBehavior);
        }

        [Fact]
        public void KhongBangNaoCoKhoaNgoaiToiTaiKhoan()
        {
            var principals = new[] { Entity<AccountDeletionRequestEntity>(), Entity<AccountDeletionVerificationEntity>(), Entity<FundOwnerTransferEntity>() }
                .SelectMany(t => t.GetForeignKeys())
                .Select(fk => fk.PrincipalEntityType.ClrType);

            Assert.DoesNotContain(typeof(UserEntity), principals);
        }

        [Theory]
        [InlineData(typeof(AccountDeletionRequestEntity), "UserId", "char(36)", true)]
        [InlineData(typeof(AccountDeletionRequestEntity), "Status", "int", false)]
        [InlineData(typeof(AccountDeletionRequestEntity), "Source", "int", false)]
        [InlineData(typeof(AccountDeletionRequestEntity), "RequestedAt", "datetime(6)", false)]
        [InlineData(typeof(AccountDeletionRequestEntity), "ScheduledDeletionAt", "datetime(6)", false)]
        [InlineData(typeof(AccountDeletionRequestEntity), "CancelledAt", "datetime(6)", true)]
        [InlineData(typeof(AccountDeletionRequestEntity), "CleanupPayload", "longtext", true)]
        [InlineData(typeof(AccountDeletionRequestEntity), "NextAttemptAt", "datetime(6)", true)]
        [InlineData(typeof(AccountDeletionRequestEntity), "AttemptCount", "int", false)]
        [InlineData(typeof(AccountDeletionRequestEntity), "LeaseUntil", "datetime(6)", true)]
        [InlineData(typeof(AccountDeletionRequestEntity), "FailedSteps", "int", false)]
        [InlineData(typeof(AccountDeletionVerificationEntity), "UserId", "char(36)", false)]
        [InlineData(typeof(AccountDeletionVerificationEntity), "TokenHash", "char(64)", false)]
        [InlineData(typeof(AccountDeletionVerificationEntity), "ClientId", "varchar(200)", false)]
        [InlineData(typeof(AccountDeletionVerificationEntity), "ProviderToken", "text", true)]
        [InlineData(typeof(AccountDeletionVerificationEntity), "RequestId", "char(36)", true)]
        [InlineData(typeof(FundOwnerTransferEntity), "TransferredAt", "datetime(6)", false)]
        [InlineData(typeof(FundOwnerTransferEntity), "SeenAt", "datetime(6)", true)]
        public void Cot_DungKieu(Type entity, string property, string columnType, bool nullable)
        {
            var column = Model.FindEntityType(entity)!.FindProperty(property)!;

            Assert.Equal(columnType, column.GetColumnType());
            Assert.Equal(nullable, column.IsNullable);
        }
    }
}
