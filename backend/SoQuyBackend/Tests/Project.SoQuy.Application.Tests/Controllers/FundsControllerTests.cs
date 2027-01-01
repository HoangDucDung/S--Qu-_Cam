using Microsoft.AspNetCore.Mvc;
using Moq;
using Project.SoQuy.Application.Contract.DTOs.Funds;
using Project.SoQuy.Application.Contract.Services.Funds;
using Project.SoQuy.Domain.Models.Commons;
using Project.SoQuy.Libs.DependencyInjection;
using SoQuy.Controller.Business.Controllers;

namespace Project.SoQuy.Application.Tests.Controllers
{
    /// <summary>
    /// POST /Funds: 201 kèm đường dẫn khi vừa tạo, 200 khi lần gửi trước đã tạo xong
    /// </summary>
    public class FundsControllerTests
    {
        private static async Task<IActionResult> Create(FundDetailDto fund, bool created)
        {
            var service = new Mock<IFundService>();
            service.Setup(x => x.CreateAsync(It.IsAny<Guid>(), It.IsAny<CreateFundDto>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync(new CreateFundResultDto { Fund = fund, Created = created });
            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<IFundService>()).Returns(service.Object);
            provider.Setup(x => x.LazyGetRequiredService<UserContext>()).Returns(new UserContext());
            return await new FundsController(provider.Object).CreateFund(new CreateFundDto());
        }

        [Fact]
        public async Task VuaTao_201_LocationTroToiChiTiet()
        {
            var fund = new FundDetailDto { Id = Guid.NewGuid() };

            var result = Assert.IsType<CreatedAtActionResult>(await Create(fund, created: true));

            Assert.Equal(nameof(FundsController.GetFund), result.ActionName);
            Assert.Equal(fund.Id, result.RouteValues!["fundId"]);
            Assert.Same(fund, result.Value);
        }

        [Fact]
        public async Task DaTaoTuLanTruoc_200()
        {
            var fund = new FundDetailDto { Id = Guid.NewGuid() };

            Assert.Same(fund, Assert.IsType<OkObjectResult>(await Create(fund, created: false)).Value);
        }
    }
}
