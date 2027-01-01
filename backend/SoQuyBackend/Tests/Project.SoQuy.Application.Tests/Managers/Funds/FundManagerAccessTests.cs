using System.Net;
using Moq;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Managers.Funds;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Managers.Funds
{
    /// <summary>
    /// Ai được xem và ai được sửa quỹ: người ngoài nhận 404 như quỹ không tồn tại, thành viên nhận 403 khi làm việc của chủ quỹ
    /// </summary>
    public class FundManagerAccessTests
    {
        private readonly FundManager _manager = new(Mock.Of<ILazyloadProvider>());
        private readonly FundEntity _fund = new() { OwnerUserId = Guid.NewGuid() };

        private FundMemberEntity Member(Guid? userId) => new() { FundId = _fund.Id, UserId = userId };

        private void AssertNotFound(FundEntity? fund, FundMemberEntity? member)
        {
            foreach (var check in new Action[] { () => _manager.EnsureMember(fund, member), () => _manager.EnsureOwner(fund, member) })
            {
                var ex = Assert.Throws<BusinessException>(check);
                Assert.Equal(ErrorCode.FundNotFound, ex.ErrorCode);
                Assert.Equal(HttpStatusCode.NotFound, ex.StatusCode);
            }
        }

        [Fact]
        public void KhongCoQuy_HoacDaXoa_404()
        {
            AssertNotFound(null, null);
            AssertNotFound(null, Member(_fund.OwnerUserId));

            _fund.IsDeleted = true;
            AssertNotFound(_fund, Member(_fund.OwnerUserId));
        }

        [Fact]
        public void NguoiNgoai_ThanhVienChiCoTen_ThanhVienQuyKhac_404()
        {
            AssertNotFound(_fund, null);
            AssertNotFound(_fund, Member(null));
            AssertNotFound(_fund, new FundMemberEntity { FundId = Guid.NewGuid(), UserId = _fund.OwnerUserId });
        }

        [Fact]
        public void ThanhVien_XemDuoc_LamViecCuaChuQuyThi403()
        {
            var member = Member(Guid.NewGuid());
            _manager.EnsureMember(_fund, member);

            var ex = Assert.Throws<BusinessException>(() => _manager.EnsureOwner(_fund, member));

            Assert.Equal(ErrorCode.FundOwnerRequired, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.Forbidden, ex.StatusCode);
        }

        [Fact]
        public void ChuQuy_Qua()
        {
            _manager.EnsureMember(_fund, Member(_fund.OwnerUserId));
            _manager.EnsureOwner(_fund, Member(_fund.OwnerUserId));
        }
    }
}
