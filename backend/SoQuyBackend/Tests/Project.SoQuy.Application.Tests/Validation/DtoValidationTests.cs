using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using SoQuy.Controller.Base.AppCoreFactory;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Contract.DTOs.Business;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.Exceptions;
using Project.SoQuy.Libs.Validation;

namespace Project.SoQuy.Application.Tests.Validation
{
    /// <summary>
    /// Kiểm tra dữ liệu đầu vào bằng attribute DataAnnotations trên DTO: mã lỗi nằm trong <c>ErrorMessage</c>
    /// ("mã|câu"), sai → 400 <c>{ errorcode, message }</c>; độ dài khớp cột DB / giới hạn app.
    /// </summary>
    public class DtoValidationTests
    {
        private static (int Code, string Message)? Error(object dto)
        {
            var raw = DtoValidator.FirstError(dto);
            return raw is null ? null : ValidationErrorParser.Parse(raw);
        }

        // ---------- Bộ tách "mã|câu" ----------

        [Fact]
        public void Parser_TachMaVaCau()
        {
            Assert.Equal((108, "Họ và tên tối đa 200 ký tự."), ValidationErrorParser.Parse("108|Họ và tên tối đa 200 ký tự."));
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("The JSON value could not be converted to System.Int32. Path: $.status")]
        [InlineData("abc|không phải số")]
        [InlineData("108|")]
        public void Parser_KhongCoMa_Tra106CauChung(string? raw)
        {
            Assert.Equal((ErrorCode.InvalidRequest, ErrorMessage.InvalidRequest), ValidationErrorParser.Parse(raw));
        }

        // ---------- Mọi attribute của DTO đều mang mã lỗi ----------

        [Fact]
        public void MoiAttributeKiemTraTrongDto_DeuCoMa107Den111()
        {
            var dtoTypes = typeof(RegisterDto).Assembly.GetTypes().Where(t => t.Namespace?.Contains(".DTOs") == true);
            var missing = new List<string>();
            foreach (var type in dtoTypes)
            {
                foreach (var property in type.GetProperties())
                {
                    foreach (var attribute in property.GetCustomAttributes(typeof(ValidationAttribute), inherit: true).Cast<ValidationAttribute>())
                    {
                        var (code, _) = ValidationErrorParser.Parse(attribute.ErrorMessage);
                        if (code is < ErrorCode.FieldRequired or > ErrorCode.FieldOutOfRange)
                            missing.Add($"{type.Name}.{property.Name} [{attribute.GetType().Name}]");
                    }
                }
            }

            Assert.Empty(missing);
        }

        // ---------- Tài khoản / hồ sơ ----------

        [Fact]
        public void UpdateUserInfo_HoTenQua50_108()
        {
            var dto = new UpdateUserInfoDto { FullName = new string('a', 51) };
            Assert.Equal((ErrorCode.FieldTooLong, "Họ và tên tối đa 50 ký tự."), Error(dto));
        }

        [Fact]
        public void Register_EmailSai_110_TenNguoiDungSai_110_MatKhauNgan_109()
        {
            Assert.Equal((ErrorCode.FieldInvalidFormat, "Email không hợp lệ."),
                Error(new RegisterDto { Email = "khong-phai-email", Password = "Matkhau1" }));
            Assert.Equal(ErrorCode.FieldInvalidFormat,
                Error(new RegisterDto { Email = "minh@example.com", Password = "Matkhau1", UserName = "có dấu" })?.Code);
            Assert.Equal((ErrorCode.FieldTooShort, "Mật khẩu phải có ít nhất 6 ký tự."),
                Error(new RegisterDto { Email = "minh@example.com", Password = "Ab1" }));
        }

        [Fact]
        public void Register_HoTenTheoCungGioiHanSuaHoSo()
        {
            var dto = new RegisterDto { Email = "minh@example.com", Password = "Matkhau1", FullName = new string('a', 51) };
            Assert.Equal(ErrorCode.FieldTooLong, Error(dto)?.Code);
        }

        [Fact]
        public void ChangePassword_MatKhauMoiQua128_108()
        {
            var dto = new ChangePasswordDto { CurrentPassword = "Matkhau1", NewPassword = new string('A', 129) };
            Assert.Equal(ErrorCode.FieldTooLong, Error(dto)?.Code);
        }

        // ---------- Phản hồi 400 của framework ----------

        [Fact]
        public void ApiValidation_UuTienLoiCoMa()
        {
            var modelState = new ModelStateDictionary();
            modelState.AddModelError("$.status", "The JSON value could not be converted.");
            modelState.AddModelError("Name", "108|Họ và tên tối đa 200 ký tự.");

            var result = ApiValidationFactory.ToBadRequest(modelState);

            Assert.Equal(400, result.StatusCode);
            Assert.Equal((108, "Họ và tên tối đa 200 ký tự."), ApiValidationFactory.FirstError(modelState));
            var body = result.Value!;
            Assert.Equal(108, body.GetType().GetProperty("errorcode")!.GetValue(body));
            Assert.Equal("Họ và tên tối đa 200 ký tự.", body.GetType().GetProperty("message")!.GetValue(body));
        }

        [Fact]
        public void ApiValidation_ChiCoLoiDocJson_106()
        {
            var modelState = new ModelStateDictionary();
            modelState.AddModelError("dto", "The dto field is required.");
            Assert.Equal((ErrorCode.InvalidRequest, ErrorMessage.InvalidRequest), ApiValidationFactory.FirstError(modelState));
        }
    }
}
