using System.Text.Json;
using Project.SoQuy.Application.Contract.DTOs.Funds;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Validation;

namespace Project.SoQuy.Application.Tests.Validation
{
    /// <summary>
    /// Đầu vào của nhóm quỹ, đọc từ JSON như khi app gửi
    /// </summary>
    public class FundDtoValidationTests
    {
        private static int? Error<T>(object body)
        {
            var dto = JsonSerializer.Deserialize<T>(JsonSerializer.Serialize(body), JsonSerializerOptions.Web)!;
            var raw = DtoValidator.FirstError(dto);
            return raw is null ? null : ValidationErrorParser.Parse(raw).Code;
        }

        private static Dictionary<string, object?> Create(string field = "name", object? value = null)
        {
            var body = new Dictionary<string, object?> { ["requestId"] = Guid.NewGuid(), ["name"] = "Đà Lạt", ["type"] = 1 };
            if (value is not null) body[field] = value;
            return body;
        }

        [Fact]
        public void ChiTenVaLoai_HopLe()
        {
            Assert.Null(Error<CreateFundDto>(Create()));
        }

        [Theory]
        [InlineData("")]
        [InlineData("   ")]
        public void TenTrong_107(string name)
        {
            Assert.Equal(ErrorCode.FieldRequired, Error<CreateFundDto>(Create("name", name)));
        }

        [Theory]
        [InlineData("name", 60)]
        [InlineData("description", 300)]
        [InlineData("customTypeName", 30)]
        public void DoDai_DoSauKhiBoDauCachHaiDau(string field, int max)
        {
            Assert.Null(Error<CreateFundDto>(Create(field, $"  {new string('a', max)}  ")));
            Assert.Equal(ErrorCode.FieldTooLong, Error<CreateFundDto>(Create(field, new string('a', max + 1))));
        }

        [Theory]
        [InlineData("requestId")]
        [InlineData("name")]
        [InlineData("type")]
        public void ThieuHoacNull_107(string field)
        {
            var missing = Create();
            missing.Remove(field);
            var isNull = Create();
            isNull[field] = null;

            Assert.Equal(ErrorCode.FieldRequired, Error<CreateFundDto>(missing));
            Assert.Equal(ErrorCode.FieldRequired, Error<CreateFundDto>(isNull));
        }

        [Fact]
        public void MaYeuCauRong_107()
        {
            Assert.Equal(ErrorCode.FieldRequired, Error<CreateFundDto>(Create("requestId", Guid.Empty)));
        }

        [Theory]
        [InlineData(0, ErrorCode.FieldInvalidFormat)]
        [InlineData(1, null)]
        [InlineData(5, null)]
        [InlineData(6, ErrorCode.FieldInvalidFormat)]
        public void Loai_Tu1Den5(int type, int? expected)
        {
            Assert.Equal(expected, Error<CreateFundDto>(Create("type", type)));
        }

        [Fact]
        public void Sua_CungLuatNhuTao_NhungQuyTacDuyetBatBuoc()
        {
            static object Update(string name = "Đà Lạt", int? type = 1, string? customTypeName = null, string? description = null, bool? requiresApproval = true) =>
                new { name, type, customTypeName, description, requiresApproval };

            Assert.Null(Error<UpdateFundDto>(Update(new string('a', 60) + " ", 5, new string('a', 30), new string('a', 300), false)));
            Assert.Equal(ErrorCode.FieldRequired, Error<UpdateFundDto>(Update(requiresApproval: null)));
            Assert.Equal(ErrorCode.FieldRequired, Error<UpdateFundDto>(Update(name: "  ")));
            Assert.Equal(ErrorCode.FieldRequired, Error<UpdateFundDto>(Update(type: null)));
            Assert.Equal(ErrorCode.FieldInvalidFormat, Error<UpdateFundDto>(Update(type: 6)));
            Assert.Equal(ErrorCode.FieldTooLong, Error<UpdateFundDto>(Update(name: new string('a', 61))));
            Assert.Equal(ErrorCode.FieldTooLong, Error<UpdateFundDto>(Update(type: 5, customTypeName: new string('a', 31))));
            Assert.Equal(ErrorCode.FieldTooLong, Error<UpdateFundDto>(Update(description: new string('a', 301))));
        }

        [Fact]
        public void QuyTacDuyet_KhongGui_MacDinhCo()
        {
            static bool Read(object body) =>
                JsonSerializer.Deserialize<CreateFundDto>(JsonSerializer.Serialize(body), JsonSerializerOptions.Web)!.RequiresApproval;

            Assert.True(Read(Create()));
            Assert.False(Read(Create("requiresApproval", false)));
        }
    }
}
