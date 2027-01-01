using System.Net;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Funds;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Funds
{
    /// <summary>
    /// POST /Funds: một commit cho quỹ, thành viên và nhật ký; gửi lại cùng mã yêu cầu chỉ ra một quỹ
    /// </summary>
    public class FundServiceCreateTests
    {
        private readonly FundServiceFixture _f = new();

        private static CreateFundDto Input(string name = "Đà Lạt tháng 3") =>
            new() { RequestId = Guid.NewGuid(), Name = name, Type = FundType.Travel };

        private void DuplicateOnCommit() =>
            _f.UnitOfWork.Setup(x => x.CommitAsync(It.IsAny<CancellationToken>())).ThrowsAsync(new DuplicateKeyException("trùng"));

        [Fact]
        public async Task TaoQuy_LuuBaBanGhiTrongMotCommit()
        {
            var input = Input();

            var result = await _f.Service.CreateAsync(_f.Owner.Id, input);

            Assert.True(result.Created);
            Assert.Equal("Đà Lạt tháng 3", result.Fund.Name);
            Assert.Equal(0m, result.Fund.Balance);
            Assert.Equal(0m, result.Fund.TotalIncome);
            Assert.Equal(0m, result.Fund.TotalExpense);
            Assert.Equal(1, result.Fund.MemberCount);
            Assert.True(result.Fund.IsOwner);
            Assert.Equal("Nguyễn An", result.Fund.OwnerName);
            Assert.Null(result.Fund.ImageUrl);
            Assert.Equal(FundServiceFixture.Now, result.Fund.CreatedAt);
            _f.Funds.Verify(x => x.AddAsync(
                It.Is<FundEntity>(e => e.Id == result.Fund.Id && e.OwnerUserId == _f.Owner.Id && e.CreateRequestId == input.RequestId),
                It.IsAny<CancellationToken>()), Times.Once);
            _f.Members.Verify(x => x.AddAsync(
                It.Is<FundMemberEntity>(m => m.FundId == result.Fund.Id && m.UserId == _f.Owner.Id), It.IsAny<CancellationToken>()), Times.Once);
            Assert.Equal(FundAuditAction.Created, Assert.Single(_f.Logs).Action);
            _f.UnitOfWork.Verify(x => x.CommitAsync(It.IsAny<CancellationToken>()), Times.Once);
            _f.UnitOfWork.Verify(x => x.BeginTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact]
        public async Task LoaiKhac_TraTenLoaiVaQuyTacDaChon()
        {
            var input = Input();
            input.Type = FundType.Other;
            input.CustomTypeName = "Quỹ từ thiện";
            input.RequiresApproval = false;

            var custom = (await _f.Service.CreateAsync(_f.Owner.Id, input)).Fund;
            var normal = (await _f.Service.CreateAsync(_f.Owner.Id, Input())).Fund;

            Assert.Equal(FundType.Other, custom.Type);
            Assert.Equal("Quỹ từ thiện", custom.CustomTypeName);
            Assert.False(custom.RequiresApproval);
            Assert.Null(normal.CustomTypeName);
            Assert.True(normal.RequiresApproval);
        }

        [Fact]
        public async Task GuiLaiCungMa_TraQuyDaLuu_KhongGhiDe()
        {
            var input = Input("Tên khác");
            DuplicateOnCommit();
            _f.Funds.Setup(x => x.GetByCreateRequestAsync(input.RequestId!.Value, _f.Owner.Id, It.IsAny<CancellationToken>())).ReturnsAsync(_f.Fund);

            var result = await _f.Service.CreateAsync(_f.Owner.Id, input);

            Assert.False(result.Created);
            Assert.Equal(_f.Fund.Id, result.Fund.Id);
            Assert.Equal("Đà Lạt", result.Fund.Name);
            // Giữa hai lần gửi có thể đã có người vào quỹ: đọc lại số người, không coi là quỹ mới
            Assert.Equal(2, result.Fund.MemberCount);
            _f.UnitOfWork.Verify(x => x.CommitAsync(It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task MaCuaNguoiKhac_HoacQuyDaXoa_3137()
        {
            DuplicateOnCommit();

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _f.Service.CreateAsync(_f.Owner.Id, Input()));

            Assert.Equal(ErrorCode.FundCreateConflict, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.Conflict, ex.StatusCode);
        }

        [Fact]
        public async Task HaiQuyTrungTen_RaHaiQuy()
        {
            var first = await _f.Service.CreateAsync(_f.Owner.Id, Input());
            var second = await _f.Service.CreateAsync(_f.Owner.Id, Input());

            Assert.True(first.Created && second.Created);
            Assert.NotEqual(first.Fund.Id, second.Fund.Id);
        }

        [Fact]
        public async Task TaiKhoanKhongCon_1003_KhongLuuGi()
        {
            var ex = await Assert.ThrowsAsync<AuthException>(() => _f.Service.CreateAsync(Guid.NewGuid(), Input()));

            Assert.Equal(ErrorCode.AccountNotFound, ex.ErrorCode);
            _f.AssertNothingSaved();
        }
    }
}
