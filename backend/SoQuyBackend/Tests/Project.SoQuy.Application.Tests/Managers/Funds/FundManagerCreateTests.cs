using Moq;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Managers.Funds;
using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Application.Tests.Managers.Funds
{
    /// <summary>
    /// Quỹ mới: giá trị ban đầu, chủ quỹ là thành viên đầu tiên, nhật ký tạo
    /// </summary>
    public class FundManagerCreateTests
    {
        private static readonly DateTime Now = new(2027, 1, 1, 8, 30, 0, DateTimeKind.Utc);

        private readonly FundManager _manager = new(Mock.Of<ILazyloadProvider>());
        private readonly Guid _userId = Guid.NewGuid();
        private readonly Guid _requestId = Guid.NewGuid();

        private FundEntity Create(string name = "Đà Lạt", string? description = null) =>
            _manager.Create(new FundInfo { Name = name, Type = FundType.Travel, Description = description }, _requestId, _userId, Now);

        [Fact]
        public void QuyMoi_GiaTriBanDau()
        {
            var fund = Create("  Đà Lạt  ", "  3 ngày ");

            Assert.NotEqual(Guid.Empty, fund.Id);
            Assert.Equal("Đà Lạt", fund.Name);
            Assert.Equal("3 ngày", fund.Description);
            Assert.Equal(FundType.Travel, fund.Type);
            Assert.Equal(0m, fund.Balance);
            Assert.True(fund.RequiresApproval);
            Assert.Null(fund.FirstTransactionAt);
            Assert.Null(fund.ImageStoredFileName);
            Assert.Equal(_userId, fund.OwnerUserId);
            Assert.Equal(_requestId, fund.CreateRequestId);
            Assert.Equal(Now, fund.CreatedAt);
            Assert.Null(fund.CreatedBy);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void MoTaTrong_Null(string? description)
        {
            Assert.Null(Create(description: description).Description);
        }

        [Fact]
        public void ChuQuy_LaThanhVienCoTaiKhoan()
        {
            var fund = Create();

            var member = _manager.CreateOwnerMember(fund, new string('a', 60), Now);

            Assert.Equal(fund.Id, member.FundId);
            Assert.Equal(_userId, member.UserId);
            Assert.Equal(new string('a', 50), member.DisplayName);
            Assert.Null(member.AccountDeletedAt);
            Assert.Equal(Now, member.CreatedAt);
            Assert.Null(member.CreatedBy);
            _manager.EnsureOwner(fund, member);
        }

        [Fact]
        public void NhatKyTao_ChiTruongCoGiaTri_TroToiThanhVien()
        {
            var fund = Create();
            var member = _manager.CreateOwnerMember(fund, "An", Now);

            var log = _manager.LogCreated(fund, member, Now);

            Assert.Equal(fund.Id, log.FundId);
            Assert.Equal(member.Id, log.ActorMemberId);
            Assert.Equal(FundAuditAction.Created, log.Action);
            Assert.Equal(Now, log.CreatedAt);
            Assert.Contains(new FundChange("name", null, "Đà Lạt"), log.Changes);
            Assert.Contains(new FundChange("type", null, "1"), log.Changes);
            Assert.DoesNotContain(log.Changes, c => c.Field == "description");
        }
    }
}
