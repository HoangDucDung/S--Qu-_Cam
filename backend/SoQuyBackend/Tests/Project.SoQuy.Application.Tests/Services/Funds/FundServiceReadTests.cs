using System.Net;
using Moq;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Funds
{
    /// <summary>
    /// GET /Funds và GET /Funds/{fundId}
    /// </summary>
    public class FundServiceReadTests
    {
        private readonly FundServiceFixture _f = new();

        [Fact]
        public async Task ChuaCoQuy_DanhSachRong()
        {
            _f.Funds.Setup(x => x.GetByUserAsync(_f.Owner.Id, It.IsAny<CancellationToken>())).ReturnsAsync([]);

            Assert.Empty(await _f.Service.GetMineAsync(_f.Owner.Id));
        }

        [Fact]
        public async Task DanhSach_GiuThuTu_DungChuQuyVaAnh()
        {
            _f.Fund.ImageStoredFileName = "funds/a/b.jpg";
            var joined = new FundEntity { Name = "Lớp 12A", OwnerUserId = Guid.NewGuid() };
            _f.Funds.Setup(x => x.GetByUserAsync(_f.Owner.Id, It.IsAny<CancellationToken>())).ReturnsAsync([joined, _f.Fund]);

            var funds = await _f.Service.GetMineAsync(_f.Owner.Id);

            Assert.Equal(["Lớp 12A", "Đà Lạt"], funds.Select(x => x.Name));
            Assert.Equal([false, true], funds.Select(x => x.IsOwner));
            Assert.Equal([null, "/media/funds/a/b.jpg"], funds.Select(x => x.ImageUrl));
        }

        [Fact]
        public async Task ChiTiet_ChuQuyVaThanhVien()
        {
            var owner = await _f.Service.GetDetailAsync(_f.Owner.Id, _f.Fund.Id);
            var member = await _f.Service.GetDetailAsync(_f.MemberUserId, _f.Fund.Id);

            Assert.True(owner.IsOwner);
            Assert.False(member.IsOwner);
            Assert.Equal("Nguyễn An", member.OwnerName);
            Assert.Null(member.ImageUrl);
            Assert.Equal([2, 2], new[] { owner.MemberCount, member.MemberCount });
        }

        [Fact]
        public async Task NguoiNgoai_3132()
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(() => _f.Service.GetDetailAsync(Guid.NewGuid(), _f.Fund.Id));

            Assert.Equal(ErrorCode.FundNotFound, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.NotFound, ex.StatusCode);
        }
    }
}
