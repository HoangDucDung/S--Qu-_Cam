using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Infrastructure.MySql.Repositories.Funds;

namespace Project.SoQuy.Application.Tests.Infrastructure.MySql
{
    /// <summary>
    /// Câu SQL mà repository quỹ gửi đi — mock không bắt được câu khóa bị EF bọc vào truy vấn con
    /// </summary>
    public class FundRepositorySqlTests
    {
        private readonly SqlRecorder _sql = new();
        private readonly Guid _fundId = Guid.NewGuid();
        private readonly Guid _userId = Guid.NewGuid();

        [Fact]
        public async Task KhoaQuy_GuiNguyenCau_KhongBocTruyVanCon()
        {
            _sql.EnqueueEmpty<FundEntity>();

            Assert.Null(await new FundRepository(_sql.CreateProvider()).GetForUpdateAsync(_fundId));

            Assert.Equal("SELECT * FROM `Funds` WHERE `Id` = @p0 AND `IsDeleted` = 0 FOR UPDATE", Assert.Single(_sql.Commands));
            Assert.Equal(_fundId, Assert.Single(_sql.Parameters.Single()));
        }

        [Fact]
        public async Task DocQuyVaThanhVien_LocXoaMem()
        {
            var provider = _sql.CreateProvider();
            await new FundRepository(provider).GetAsync(_fundId);
            await new FundMemberRepository(provider).GetByUserAsync(_fundId, _userId);

            Assert.All(_sql.Commands, sql => Assert.Contains("IsDeleted", sql[sql.IndexOf("WHERE", StringComparison.Ordinal)..]));
        }

        [Fact]
        public async Task NguoiKhacCoTaiKhoan_BoQuaNguoiChiCoTen_VaChuQuy()
        {
            _sql.EnqueueScalar(true);
            Assert.True(await new FundMemberRepository(_sql.CreateProvider()).HasOtherAccountsAsync(_fundId, _userId));

            var sql = Assert.Single(_sql.Commands);
            Assert.Contains("`UserId` IS NOT NULL", sql);
            Assert.Contains("`UserId` <> @", sql);
            Assert.Equal([_fundId, _userId], _sql.Parameters.Single());
        }

        [Fact]
        public async Task ChiTiet_MotTruyVan_DieuKienThanhVienNamTrongCauLenh()
        {
            Assert.Null(await new FundRepository(_sql.CreateProvider()).GetOverviewAsync(_fundId, _userId));

            var sql = Assert.Single(_sql.Commands);
            Assert.Contains("`FundMembers`", sql);
            Assert.Contains("`AspNetUsers`", sql);
            // Số người nằm trong cùng câu lệnh, bỏ người đã xóa tài khoản
            Assert.Contains("COUNT(*)", sql);
            Assert.Contains("`AccountDeletedAt` IS NULL", sql);
            Assert.Contains(_fundId, _sql.Parameters.Single());
            Assert.Contains(_userId, _sql.Parameters.Single());
        }

        [Fact]
        public async Task DanhSach_MotTruyVan_MoiThamGiaTruoc()
        {
            Assert.Empty(await new FundRepository(_sql.CreateProvider()).GetByUserAsync(_userId));

            var sql = Assert.Single(_sql.Commands);
            // Xếp theo lúc vào quỹ (f = FundMembers), không phải lúc tạo quỹ
            Assert.Contains("FROM `FundMembers` AS `f`", sql);
            Assert.Contains("ORDER BY `f`.`CreatedAt` DESC", sql);
            Assert.Equal(_userId, Assert.Single(_sql.Parameters.Single()));
        }

        [Fact]
        public async Task TimTheoMaYeuCau_ChiQuyChuaXoaCuaNguoiGoi()
        {
            var requestId = Guid.NewGuid();
            Assert.Null(await new FundRepository(_sql.CreateProvider()).GetByCreateRequestAsync(requestId, _userId));

            var sql = Assert.Single(_sql.Commands);
            Assert.Contains("`OwnerUserId` =", sql);
            Assert.Contains("IsDeleted", sql[sql.IndexOf("WHERE", StringComparison.Ordinal)..]);
            Assert.Equal([requestId, _userId], _sql.Parameters.Single());
        }
    }
}
