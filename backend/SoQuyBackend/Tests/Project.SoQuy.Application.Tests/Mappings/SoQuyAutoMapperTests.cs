using Project.SoQuy.Application.Contract.DTOs.Business;
using Project.SoQuy.Application.Contract.DTOs.Funds;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Models.Business;
using Project.SoQuy.Domain.Models.Funds;

namespace Project.SoQuy.Application.Tests.Mappings
{
    /// <summary>
    /// Cấu hình <see cref="SoQuyAutoMapper"/>: mọi trường đích phải được map hoặc Ignore rõ ràng,
    /// và các map có quy tắc riêng (trim, ảnh đã xoá, giữ trường không thuộc DTO…) đúng như service cũ
    /// </summary>
    public class SoQuyAutoMapperTests
    {
        private static readonly AutoMapper.IMapper Mapper = TestMapper.Instance;

        [Fact]
        public void Configuration_IsValid()
        {
            TestMapper.Configuration.AssertConfigurationIsValid();
        }

        [Fact]
        public void User_ToUserInfo_MapsId()
        {
            var user = new UserEntity { Id = Guid.NewGuid(), UserName = "an", FullName = "An" };

            var dto = Mapper.Map<UserInfoDto>(user);

            Assert.Equal(user.Id, dto.UserId);
            Assert.Equal("an", dto.UserName);
        }

        [Fact]
        public void User_ToUserInfo_MapsLegalVersions()
        {
            var notAccepted = Mapper.Map<UserInfoDto>(new UserEntity { Id = Guid.NewGuid(), UserName = "an" });
            var accepted = Mapper.Map<UserInfoDto>(new UserEntity { Id = Guid.NewGuid(), UserName = "an", LegalAcceptedVersion = "2026-12-15" });

            // phiên bản hiện hành luôn là hằng của máy chủ; null = chưa đồng ý
            Assert.Equal(Project.SoQuy.Domain.Share.Constants.Base.LegalConstants.CurrentVersion, notAccepted.LegalVersion);
            Assert.Null(notAccepted.LegalAcceptedVersion);
            Assert.Equal("2026-12-15", accepted.LegalAcceptedVersion);
        }

        [Fact]
        public void AvatarUpload_ToImageUploadFile_KeepsStream()
        {
            using var stream = new MemoryStream([1, 2, 3]);

            var file = Mapper.Map<ImageUploadFile>(new AvatarUploadDto { FileName = "avatar.jpg", SizeBytes = 3, Content = stream });

            Assert.Same(stream, file.Content);
            Assert.Equal("avatar.jpg", file.FileName);
            Assert.Equal(3, file.SizeBytes);
        }

        [Fact]
        public void Fund_ToDetail_NgayTaoLaUtc()
        {
            // DB trả về Kind = Unspecified
            var fund = new FundEntity { Name = "Đà Lạt", CreatedAt = new DateTime(2027, 1, 1, 8, 30, 0, DateTimeKind.Unspecified) };

            var dto = Mapper.Map<FundDetailDto>(new FundOverview
            {
                Fund = fund, OwnerName = "An", MemberCount = 3, TotalIncome = 500_000m, TotalExpense = 200_000m
            });

            Assert.Equal(fund.Id, dto.Id);
            Assert.Equal("An", dto.OwnerName);
            Assert.Equal(3, dto.MemberCount);
            Assert.Equal(500_000m, dto.TotalIncome);
            Assert.Equal(200_000m, dto.TotalExpense);
            Assert.Contains("\"2027-01-01T08:30:00Z\"", System.Text.Json.JsonSerializer.Serialize(dto));
        }
    }
}
