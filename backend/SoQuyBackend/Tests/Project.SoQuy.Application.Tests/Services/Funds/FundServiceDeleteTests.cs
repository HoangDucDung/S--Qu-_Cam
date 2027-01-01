using Moq;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Funds
{
    /// <summary>
    /// DELETE /Funds/{fundId}: điều kiện đọc SAU khi khóa dòng quỹ, xóa mềm quỹ cùng thành viên trong một commit
    /// </summary>
    public class FundServiceDeleteTests
    {
        private readonly FundServiceFixture _f = new();
        private readonly List<FundMemberEntity> _members;
        private bool _hasOthers;

        public FundServiceDeleteTests()
        {
            // Chủ quỹ, một người chỉ thêm bằng tên, một người đã xóa tài khoản
            _members =
            [
                new() { FundId = _f.Fund.Id, UserId = _f.Owner.Id },
                new() { FundId = _f.Fund.Id, DisplayName = "Chỉ có tên" },
                new() { FundId = _f.Fund.Id, DisplayName = "Đã xóa", AccountDeletedAt = FundServiceFixture.Now.AddDays(-1) }
            ];
            _f.Members.Setup(x => x.HasOtherAccountsAsync(_f.Fund.Id, _f.Owner.Id, It.IsAny<CancellationToken>()))
                .Callback(() => _f.Calls.Add("others")).ReturnsAsync(() => _hasOthers);
            _f.Members.Setup(x => x.GetByFundAsync(_f.Fund.Id, It.IsAny<CancellationToken>())).ReturnsAsync(_members);
        }

        private async Task AssertRejected(Guid userId, Guid fundId, int errorCode)
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(() => _f.Service.DeleteAsync(userId, fundId));

            Assert.Equal(errorCode, ex.ErrorCode);
            Assert.Equal("rollback", _f.Calls[^1]);
            Assert.False(_f.Fund.IsDeleted);
            _f.AssertNothingSaved();
        }

        [Fact]
        public async Task QuyTrong_KeCaCoNguoiChiCoTenVaNguoiDaXoaTaiKhoan_XoaMemTatCa()
        {
            await _f.Service.DeleteAsync(_f.Owner.Id, _f.Fund.Id);

            Assert.Equal(["begin", "lock", "member", "others", "commit"], _f.Calls);
            Assert.True(_f.Fund.IsDeleted);
            Assert.All(_members, m => Assert.True(m.IsDeleted));
            Assert.Equal(FundAuditAction.Deleted, Assert.Single(_f.Logs).Action);
            // Tệp ảnh giữ lại tới khi chủ quỹ xóa tài khoản
            _f.Storage.Verify(x => x.DeleteAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
            _f.Storage.Verify(x => x.DeleteOwnerAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact]
        public async Task DaCoGiaoDich_3135()
        {
            _f.Fund.FirstTransactionAt = FundServiceFixture.Now;
            await AssertRejected(_f.Owner.Id, _f.Fund.Id, ErrorCode.FundHasTransactions);
        }

        [Fact]
        public async Task ConNguoiKhacCoTaiKhoan_3136()
        {
            _hasOthers = true;
            await AssertRejected(_f.Owner.Id, _f.Fund.Id, ErrorCode.FundHasOtherMembers);
        }

        [Fact]
        public async Task ThanhVien_3133_NguoiNgoai_3132_DaXoa_3132()
        {
            await AssertRejected(_f.MemberUserId, _f.Fund.Id, ErrorCode.FundOwnerRequired);
            await AssertRejected(Guid.NewGuid(), _f.Fund.Id, ErrorCode.FundNotFound);
            await AssertRejected(_f.Owner.Id, Guid.NewGuid(), ErrorCode.FundNotFound);
        }

        [Fact]
        public async Task CommitLoi_Rollback_NemLai()
        {
            _f.UnitOfWork.Setup(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>())).ThrowsAsync(new InvalidOperationException("db"));

            await Assert.ThrowsAsync<InvalidOperationException>(() => _f.Service.DeleteAsync(_f.Owner.Id, _f.Fund.Id));

            Assert.Equal("rollback", _f.Calls[^1]);
        }

        [Theory]
        [InlineData(false, false, FundDeleteBlockReason.None)]
        [InlineData(false, true, FundDeleteBlockReason.HasOtherMembers)]
        [InlineData(true, true, FundDeleteBlockReason.HasTransactions)]
        public async Task ChiTiet_BaoTruocLyDo(bool hasTransaction, bool hasOthers, FundDeleteBlockReason expected)
        {
            _f.Fund.FirstTransactionAt = hasTransaction ? FundServiceFixture.Now : null;
            _hasOthers = hasOthers;

            Assert.Equal(expected, (await _f.Service.GetDetailAsync(_f.Owner.Id, _f.Fund.Id)).DeleteBlockReason);
        }
    }
}
