using Moq;
using Project.SoQuy.Application.Contract.DTOs.Funds;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Funds
{
    /// <summary>
    /// PUT /Funds/{fundId}: khóa dòng trước, kiểm sau, lưu kèm nhật ký trong một commit
    /// </summary>
    public class FundServiceUpdateTests
    {
        private readonly FundServiceFixture _f = new();

        private static UpdateFundDto Input(string name = "Đà Lạt", FundType type = FundType.Travel, bool requiresApproval = true) =>
            new() { Name = name, Type = type, RequiresApproval = requiresApproval };

        private async Task AssertRejected(Guid userId, Guid fundId, UpdateFundDto input, int errorCode)
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(() => _f.Service.UpdateAsync(userId, fundId, input));

            Assert.Equal(errorCode, ex.ErrorCode);
            Assert.Equal("begin", _f.Calls[0]);
            Assert.Equal("rollback", _f.Calls[^1]);
            _f.AssertNothingSaved();
        }

        [Fact]
        public async Task DoiTenVaQuyTac_KhoaTruocKhiDocThanhVien_MotDongNhatKy()
        {
            var dto = await _f.Service.UpdateAsync(_f.Owner.Id, _f.Fund.Id, Input("Đà Lạt 2027", requiresApproval: false));

            Assert.Equal(["begin", "lock", "member", "commit"], _f.Calls);
            Assert.Equal("Đà Lạt 2027", dto.Name);
            Assert.False(dto.RequiresApproval);
            var log = Assert.Single(_f.Logs);
            Assert.Equal(FundAuditAction.Updated, log.Action);
            Assert.Equal(FundServiceFixture.Now, log.CreatedAt);
            Assert.Equal([new FundChange("name", "Đà Lạt", "Đà Lạt 2027"), new("requiresApproval", "true", "false")], log.Changes);
        }

        [Fact]
        public async Task KhongDoiGi_200_KhongNhatKy()
        {
            var dto = await _f.Service.UpdateAsync(_f.Owner.Id, _f.Fund.Id, Input());

            Assert.Equal("Đà Lạt", dto.Name);
            Assert.Empty(_f.Logs);
            Assert.Null(_f.Fund.UpdatedAt);
        }

        [Fact]
        public async Task DoiLoai_GiuQuyTacDangLaKhong()
        {
            _f.Fund.RequiresApproval = false;

            var dto = await _f.Service.UpdateAsync(_f.Owner.Id, _f.Fund.Id, Input(type: FundType.Family, requiresApproval: false));

            Assert.Equal(FundType.Family, dto.Type);
            Assert.False(dto.RequiresApproval);
            Assert.Equal("type", Assert.Single(Assert.Single(_f.Logs).Changes).Field);
        }

        [Fact]
        public async Task DaCoGiaoDich_DoiLoai_3134_DoiTenThiDuoc()
        {
            _f.Fund.FirstTransactionAt = FundServiceFixture.Now;
            await AssertRejected(_f.Owner.Id, _f.Fund.Id, Input("Tên mới", FundType.Club), ErrorCode.FundTypeLocked);
            Assert.Equal("Đà Lạt", _f.Fund.Name);

            var dto = await _f.Service.UpdateAsync(_f.Owner.Id, _f.Fund.Id, Input("Tên mới", requiresApproval: false));

            Assert.Equal("Tên mới", dto.Name);
            Assert.True(dto.IsTypeLocked);
        }

        [Fact]
        public async Task ThanhVien_3133_NguoiNgoai_3132_QuyKhongCo_3132()
        {
            await AssertRejected(_f.MemberUserId, _f.Fund.Id, Input("x"), ErrorCode.FundOwnerRequired);
            await AssertRejected(Guid.NewGuid(), _f.Fund.Id, Input("x"), ErrorCode.FundNotFound);
            await AssertRejected(_f.Owner.Id, Guid.NewGuid(), Input("x"), ErrorCode.FundNotFound);
        }

        [Fact]
        public async Task CommitLoi_Rollback_NemLai()
        {
            _f.UnitOfWork.Setup(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>())).ThrowsAsync(new InvalidOperationException("db"));

            await Assert.ThrowsAsync<InvalidOperationException>(() => _f.Service.UpdateAsync(_f.Owner.Id, _f.Fund.Id, Input("x")));

            Assert.Equal("rollback", _f.Calls[^1]);
        }
    }
}
