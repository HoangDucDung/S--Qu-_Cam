using Moq;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Managers.Funds;
using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Application.Tests.Managers.Funds
{
    /// <summary>
    /// Loại quỹ, tên loại tự đặt và quy tắc duyệt khi tạo quỹ
    /// </summary>
    public class FundManagerTypeTests
    {
        private static readonly DateTime Now = new(2027, 1, 1, 8, 30, 0, DateTimeKind.Utc);

        private readonly FundManager _manager = new(Mock.Of<ILazyloadProvider>());

        private FundEntity Create(FundType type, string? customTypeName = null, bool requiresApproval = true) =>
            _manager.Create(new FundInfo { Name = "Quỹ", Type = type, CustomTypeName = customTypeName, RequiresApproval = requiresApproval },
                Guid.NewGuid(), Guid.NewGuid(), Now);

        private List<FundChange> CreatedChanges(FundEntity fund) =>
            _manager.LogCreated(fund, _manager.CreateOwnerMember(fund, "An", Now), Now).Changes;

        [Theory]
        [InlineData(FundType.Travel)]
        [InlineData(FundType.Club)]
        [InlineData(FundType.Family)]
        [InlineData(FundType.Class)]
        [InlineData(FundType.Other)]
        public void NamLoai_LuuDungLoai_MacDinhCanDuyet(FundType type)
        {
            var fund = Create(type);

            Assert.Equal(type, fund.Type);
            Assert.True(fund.RequiresApproval);
            Assert.Contains(new FundChange("type", null, ((int)type).ToString()), CreatedChanges(fund));
        }

        [Theory]
        [InlineData(FundType.Other, "  Quỹ từ thiện ", "Quỹ từ thiện")]
        [InlineData(FundType.Other, "", null)]
        [InlineData(FundType.Other, "   ", null)]
        [InlineData(FundType.Other, null, null)]
        [InlineData(FundType.Travel, "Quỹ từ thiện", null)]
        public void TenLoaiTuDat_ChiGiuKhiLoaiKhac(FundType type, string? input, string? expected)
        {
            var fund = Create(type, input);

            Assert.Equal(expected, fund.CustomTypeName);
            Assert.Equal(expected, CreatedChanges(fund).SingleOrDefault(c => c.Field == "customTypeName")?.New);
        }

        [Theory]
        [InlineData(true, "true")]
        [InlineData(false, "false")]
        public void QuyTacDuyet_LuuVaGhiNhatKy(bool requiresApproval, string logged)
        {
            var fund = Create(FundType.Travel, requiresApproval: requiresApproval);

            Assert.Equal(requiresApproval, fund.RequiresApproval);
            Assert.Contains(new FundChange("requiresApproval", null, logged), CreatedChanges(fund));
        }
    }
}
