using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Models.Funds;

namespace Project.SoQuy.Application.Tests.Infrastructure.MySql
{
    /// <summary>
    /// Mô hình EF của ba bảng quỹ khớp data-model.md. Chỉ dựng mô hình, không mở kết nối
    /// </summary>
    public class FundModelTests
    {
        private static readonly IModel Model = CreateModel();

        private static IModel CreateModel()
        {
            using var context = new SqlRecorder().CreateContext();
            return context.GetService<IDesignTimeModel>().Model;
        }

        private static IEntityType Entity<T>() => Model.FindEntityType(typeof(T))!;

        private static IProperty Property<T>(string name) => Entity<T>().FindProperty(name)!;

        [Theory]
        [InlineData(typeof(FundEntity), nameof(FundEntity.OwnerUserId), typeof(UserEntity), DeleteBehavior.Restrict)]
        [InlineData(typeof(FundMemberEntity), nameof(FundMemberEntity.FundId), typeof(FundEntity), DeleteBehavior.Cascade)]
        [InlineData(typeof(FundMemberEntity), nameof(FundMemberEntity.UserId), typeof(UserEntity), DeleteBehavior.Restrict)]
        [InlineData(typeof(FundAuditLogEntity), nameof(FundAuditLogEntity.FundId), typeof(FundEntity), DeleteBehavior.Cascade)]
        [InlineData(typeof(FundAuditLogEntity), nameof(FundAuditLogEntity.ActorMemberId), typeof(FundMemberEntity), DeleteBehavior.Cascade)]
        public void KhoaNgoai_DungBangVaCachXoa(Type entity, string property, Type principal, DeleteBehavior behavior)
        {
            var foreignKey = Assert.Single(Model.FindEntityType(entity)!.GetForeignKeys(), fk => fk.Properties.Single().Name == property);

            Assert.Equal(principal, foreignKey.PrincipalEntityType.ClrType);
            Assert.Equal(behavior, foreignKey.DeleteBehavior);
        }

        [Fact]
        public void HaiKhoaDuyNhat_ChongTaoTrungVaVaoQuyHaiLan()
        {
            static IEnumerable<string> Unique(IEntityType type) =>
                type.GetIndexes().Where(i => i.IsUnique).Select(i => string.Join(",", i.Properties.Select(p => p.Name)));

            Assert.Equal(["CreateRequestId"], Unique(Entity<FundEntity>()));
            Assert.Equal(["FundId,UserId"], Unique(Entity<FundMemberEntity>()));
        }

        [Theory]
        [InlineData(nameof(FundEntity.Id), "char(36)", false)]
        [InlineData(nameof(FundEntity.Name), "varchar(60)", false)]
        [InlineData(nameof(FundEntity.Type), "int", false)]
        [InlineData(nameof(FundEntity.CustomTypeName), "varchar(30)", true)]
        [InlineData(nameof(FundEntity.Description), "varchar(300)", true)]
        [InlineData(nameof(FundEntity.ImageStoredFileName), "varchar(100)", true)]
        [InlineData(nameof(FundEntity.RequiresApproval), "tinyint(1)", false)]
        [InlineData(nameof(FundEntity.OwnerUserId), "char(36)", false)]
        [InlineData(nameof(FundEntity.Balance), "decimal(18,0)", false)]
        [InlineData(nameof(FundEntity.FirstTransactionAt), "datetime(6)", true)]
        [InlineData(nameof(FundEntity.CreateRequestId), "char(36)", false)]
        public void CotCuaQuy_DungKieu(string property, string columnType, bool nullable)
        {
            Assert.Equal(columnType, Property<FundEntity>(property).GetColumnType());
            Assert.Equal(nullable, Property<FundEntity>(property).IsNullable);
        }

        [Theory]
        [InlineData(nameof(FundMemberEntity.UserId), "char(36)", true)]
        [InlineData(nameof(FundMemberEntity.DisplayName), "varchar(50)", false)]
        [InlineData(nameof(FundMemberEntity.AccountDeletedAt), "datetime(6)", true)]
        public void CotCuaThanhVien_DungKieu(string property, string columnType, bool nullable)
        {
            Assert.Equal(columnType, Property<FundMemberEntity>(property).GetColumnType());
            Assert.Equal(nullable, Property<FundMemberEntity>(property).IsNullable);
        }

        [Fact]
        public void KhongCotNaoCoDefault()
        {
            var withDefault = new[] { Entity<FundEntity>(), Entity<FundMemberEntity>(), Entity<FundAuditLogEntity>() }
                .SelectMany(t => t.GetProperties())
                .Where(p => p.GetDefaultValueSql() is not null || p.TryGetDefaultValue(out _))
                .Select(p => p.Name);

            Assert.Empty(withDefault);
        }

        [Fact]
        public void QuyVaThanhVien_LocXoaMem_NhatKyThiKhong()
        {
            Assert.NotEmpty(Entity<FundEntity>().GetDeclaredQueryFilters());
            Assert.NotEmpty(Entity<FundMemberEntity>().GetDeclaredQueryFilters());
            Assert.Empty(Entity<FundAuditLogEntity>().GetDeclaredQueryFilters());
        }

        [Fact]
        public void NhatKy_ThayDoiLaJson_KhoaVietThuong_DocGhiLaiDung()
        {
            var property = Property<FundAuditLogEntity>(nameof(FundAuditLogEntity.Changes));
            var converter = property.GetValueConverter()!;
            List<FundChange> changes = [new("name", "Đà Lạt", "Đà Lạt tháng 3"), new("description", null, "3 ngày \"vui\"")];

            var json = (string)converter.ConvertToProvider(changes)!;

            Assert.Equal("json", property.GetColumnType());
            Assert.Equal(
                """[{"field":"name","old":"Đà Lạt","new":"Đà Lạt tháng 3"},{"field":"description","old":null,"new":"3 ngày \"vui\""}]""", json);
            Assert.Equal(changes, (List<FundChange>)converter.ConvertFromProvider(json)!);
            Assert.Equal("[]", converter.ConvertToProvider(new List<FundChange>()));
        }

        [Fact]
        public void NhatKy_NhanRaThayDoiTrongDanhSach()
        {
            var comparer = Property<FundAuditLogEntity>(nameof(FundAuditLogEntity.Changes)).GetValueComparer();
            List<FundChange> changes = [new("name", "a", "b")];
            var snapshot = (List<FundChange>)comparer.Snapshot(changes)!;

            Assert.True(comparer.Equals(changes, snapshot));
            changes.Add(new("type", "1", "2"));
            Assert.False(comparer.Equals(changes, snapshot));
        }
    }
}
