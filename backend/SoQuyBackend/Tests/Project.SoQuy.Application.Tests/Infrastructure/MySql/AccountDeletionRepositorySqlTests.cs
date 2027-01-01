using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Infrastructure.MySql.Repositories.Auths;

namespace Project.SoQuy.Application.Tests.Infrastructure.MySql
{
    /// <summary>
    /// Câu SQL khi xóa tài khoản có quỹ: khóa quỹ không bị bọc truy vấn con, đúng thứ tự khóa ngoại, gồm cả quỹ đã xóa mềm
    /// </summary>
    public class AccountDeletionRepositorySqlTests
    {
        private static readonly DateTime Now = new(2027, 1, 1, 8, 0, 0, DateTimeKind.Utc);

        private readonly SqlRecorder _sql = new();
        private readonly AccountDeletionRepository _repository;
        private readonly Guid _userId = Guid.NewGuid();

        public AccountDeletionRepositorySqlTests()
        {
            _repository = new AccountDeletionRepository(_sql.CreateProvider());
        }

        [Fact]
        public async Task KhoaQuyDangLamChu_TheoIdTangDan_GomCaQuyDaXoaMem()
        {
            _sql.EnqueueEmpty<FundEntity>();

            Assert.Empty(await _repository.LockOwnedFundsAsync(_userId));

            Assert.Equal("SELECT * FROM `Funds` WHERE `OwnerUserId` = @p0 ORDER BY `Id` FOR UPDATE", Assert.Single(_sql.Commands));
            Assert.Equal(_userId, Assert.Single(_sql.Parameters.Single()));
        }

        [Fact]
        public async Task KhoaTaiKhoan_TheoIdTangDan_BoTrung_GiaTriDiQuaThamSo()
        {
            var other = Guid.NewGuid();
            _sql.EnqueueEmpty<UserEntity>();

            Assert.Empty(await _repository.LockUsersAsync([_userId, other, _userId]));
            Assert.Empty(await _repository.LockUsersAsync([]));

            Assert.Equal("SELECT * FROM `AspNetUsers` WHERE `Id` IN (@p0, @p1) ORDER BY `Id` FOR UPDATE", Assert.Single(_sql.Commands));
            Assert.Equal([_userId, other], _sql.Parameters.Single());
        }

        [Theory]
        [InlineData(true)]
        [InlineData(false)]
        public async Task ConNguoiKhacCoTaiKhoan_MotTruyVan(bool exists)
        {
            _sql.EnqueueScalar(exists);

            Assert.Equal(exists, await _repository.HasOwnedFundWithOtherAccountsAsync(_userId));

            var sql = Assert.Single(_sql.Commands);
            Assert.Contains("`UserId` IS NOT NULL", sql);
            Assert.Contains("<>", sql);
        }

        [Fact]
        public async Task XoaDuLieu_GoThanhVien_RoiXoaQuy_RoiTaiKhoan()
        {
            var fundId = Guid.NewGuid();
            _sql.EnqueueScalar(new string('a', 49) + "😀");
            _sql.EnqueueScalar(fundId);

            Assert.True(await _repository.DetachMembersAsync(_userId, Now));
            Assert.Equal([fundId], await _repository.DeleteOwnedFundsAsync(_userId));
            Assert.True(await _repository.DeleteUserAsync(_userId));

            Assert.Equal(6, _sql.Commands.Count);
            Assert.StartsWith("UPDATE `FundMembers`", _sql.Commands[1]);
            Assert.StartsWith("SELECT", _sql.Commands[2]);
            Assert.Contains("DELETE FROM", _sql.Commands[3]);
            Assert.Contains("`Funds`", _sql.Commands[3]);
            Assert.Contains("`RefreshTokens`", _sql.Commands[4]);
            Assert.Contains("`AspNetUsers`", _sql.Commands[5]);
            // Kể cả dòng đã xóa mềm: còn sót là khóa ngoại RESTRICT chặn việc xóa tài khoản
            Assert.DoesNotContain("IsDeleted", string.Join(' ', _sql.Commands));
            // Tên cắt ở 50, không cắt đôi biểu tượng cảm xúc
            Assert.Contains(new string('a', 49), _sql.Parameters[1]);
            Assert.Contains(Now, _sql.Parameters[1]);
        }

        [Fact]
        public async Task KhongConTaiKhoan_TraFalse_KhongGhiGi()
        {
            Assert.False(await _repository.DetachMembersAsync(_userId, Now));

            Assert.Single(_sql.Commands);
        }
    }
}
