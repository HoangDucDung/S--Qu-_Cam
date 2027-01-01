using System.Net;
using Moq;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Managers.Funds;
using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Managers.Funds
{
    /// <summary>
    /// Sửa thông tin quỹ: chỉ ghi trường thật sự đổi, loại khóa từ giao dịch đầu tiên
    /// </summary>
    public class FundManagerUpdateTests
    {
        private static readonly DateTime Now = new(2027, 1, 2, 8, 30, 0, DateTimeKind.Utc);

        private readonly FundManager _manager = new(Mock.Of<ILazyloadProvider>());
        private readonly FundEntity _fund = new()
        {
            Name = "Đà Lạt", Type = FundType.Other, CustomTypeName = "Từ thiện", Description = "3 ngày", RequiresApproval = false
        };

        /// <summary>Đúng những gì quỹ đang có</summary>
        private FundInfo Same() => new()
        {
            Name = _fund.Name, Type = _fund.Type, CustomTypeName = _fund.CustomTypeName,
            Description = _fund.Description, RequiresApproval = _fund.RequiresApproval
        };

        [Fact]
        public void DoiTenVaQuyTac_ChiGhiHaiTruong()
        {
            var info = Same();
            info.Name = " Đà Lạt tháng 3 ";
            info.RequiresApproval = true;

            var changes = _manager.UpdateInfo(_fund, info, Now);

            Assert.Equal([new("name", "Đà Lạt", "Đà Lạt tháng 3"), new("requiresApproval", "false", "true")], changes);
            Assert.Equal("Đà Lạt tháng 3", _fund.Name);
            Assert.True(_fund.RequiresApproval);
            Assert.Equal(Now, _fund.UpdatedAt);
            Assert.Null(_fund.UpdatedBy);
        }

        [Fact]
        public void KhongDoiGi_KeCaThemDauCach_KhongGhiUpdatedAt()
        {
            var info = Same();
            info.Name = "  Đà Lạt ";
            info.CustomTypeName = " Từ thiện ";

            Assert.Empty(_manager.UpdateInfo(_fund, info, Now));
            Assert.Null(_fund.UpdatedAt);
        }

        [Fact]
        public void ChuaCoGiaoDich_DoiLoai_BoTenLoai_GiuQuyTac()
        {
            var info = Same();
            info.Type = FundType.Travel;

            var changes = _manager.UpdateInfo(_fund, info, Now);

            Assert.Equal([new("type", "5", "1"), new("customTypeName", "Từ thiện", null)], changes);
            Assert.False(_fund.RequiresApproval);
        }

        [Fact]
        public void XoaMoTa_GhiNull()
        {
            var info = Same();
            info.Description = "  ";

            Assert.Equal([new FundChange("description", "3 ngày", null)], _manager.UpdateInfo(_fund, info, Now));
            Assert.Null(_fund.Description);
        }

        [Theory]
        [InlineData(FundType.Travel, "Từ thiện")]
        [InlineData(FundType.Other, "Tên khác")]
        [InlineData(FundType.Other, null)]
        public void DaCoGiaoDich_DoiLoaiHoacTenLoai_3134_KhongSuaGi(FundType type, string? customTypeName)
        {
            _fund.FirstTransactionAt = Now.AddDays(-1);
            var info = new FundInfo { Name = "Tên mới", Type = type, CustomTypeName = customTypeName, Description = "mới", RequiresApproval = true };

            var ex = Assert.Throws<BusinessException>(() => _manager.UpdateInfo(_fund, info, Now));

            Assert.Equal(ErrorCode.FundTypeLocked, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.Conflict, ex.StatusCode);
            Assert.Equal("Đà Lạt", _fund.Name);
            Assert.Equal(FundType.Other, _fund.Type);
            Assert.Equal("Từ thiện", _fund.CustomTypeName);
            Assert.Equal("3 ngày", _fund.Description);
            Assert.False(_fund.RequiresApproval);
            Assert.Null(_fund.UpdatedAt);
        }

        [Fact]
        public void DaCoGiaoDich_GiuLoai_VanSuaDuocTruongKhac()
        {
            _fund.FirstTransactionAt = Now.AddDays(-1);
            var info = Same();
            info.Name = "Tên mới";
            info.RequiresApproval = true;

            Assert.Equal(["name", "requiresApproval"], _manager.UpdateInfo(_fund, info, Now).Select(c => c.Field));
        }
    }
}
