using System.Net;
using Moq;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Managers.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Managers.Funds
{
    /// <summary>
    /// Khi nào xóa được quỹ; lý do báo trước cho app và lỗi khi xóa dùng chung một quy tắc
    /// </summary>
    public class FundManagerDeleteTests
    {
        private static readonly DateTime Now = new(2027, 1, 1, 8, 30, 0, DateTimeKind.Utc);

        private readonly FundManager _manager = new(Mock.Of<ILazyloadProvider>());
        private readonly FundEntity _fund = new() { Name = "Quỹ nhầm", OwnerUserId = Guid.NewGuid() };

        [Theory]
        [InlineData(true, false, FundDeleteBlockReason.HasTransactions, ErrorCode.FundHasTransactions)]
        [InlineData(false, true, FundDeleteBlockReason.HasOtherMembers, ErrorCode.FundHasOtherMembers)]
        [InlineData(true, true, FundDeleteBlockReason.HasTransactions, ErrorCode.FundHasTransactions)]
        public void KhongXoaDuoc_LyDoKhopMaLoi(bool hasTransaction, bool hasOthers, FundDeleteBlockReason reason, int errorCode)
        {
            _fund.FirstTransactionAt = hasTransaction ? Now : null;

            Assert.Equal(reason, _manager.GetDeleteBlockReason(_fund, hasOthers));
            var ex = Assert.Throws<BusinessException>(() => _manager.EnsureDeletable(_fund, hasOthers));
            Assert.Equal(errorCode, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.Conflict, ex.StatusCode);
        }

        [Fact]
        public void QuyTrong_XoaDuoc()
        {
            Assert.Equal(FundDeleteBlockReason.None, _manager.GetDeleteBlockReason(_fund, false));
            _manager.EnsureDeletable(_fund, false);
        }

        [Fact]
        public void DanhDauXoa_CaQuyLanThanhVien_NhatKyKhongCoTruongNao()
        {
            FundMemberEntity owner = new() { FundId = _fund.Id, UserId = _fund.OwnerUserId }, named = new() { FundId = _fund.Id };

            _manager.MarkDeleted(_fund, [owner, named], Now);
            var log = _manager.LogDeleted(_fund, owner, Now);

            Assert.True(_fund.IsDeleted && owner.IsDeleted && named.IsDeleted);
            Assert.Equal(Now, _fund.UpdatedAt);
            Assert.Equal(FundAuditAction.Deleted, log.Action);
            Assert.Equal(owner.Id, log.ActorMemberId);
            Assert.Empty(log.Changes);
        }
    }
}
