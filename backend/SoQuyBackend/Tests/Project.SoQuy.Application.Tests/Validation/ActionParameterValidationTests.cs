using System.ComponentModel.DataAnnotations;
using System.Reflection;
using Microsoft.AspNetCore.Mvc;
using SoQuy.Controller.Auth.Controllers;
using SoQuy.Controller.Business.Controllers;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Validation;

namespace Project.SoQuy.Application.Tests.Validation
{
    /// <summary>
    /// Tham số chuỗi nhận thẳng ở action (query / route / body vô hướng) cũng phải giới hạn độ dài bằng attribute có mã
    /// (<c>.claude/rules/input-validation.md</c>) — <c>[ApiController]</c> kiểm tra cả tham số cấp cao nhất → 400 mã 108.
    /// </summary>
    public class ActionParameterValidationTests
    {
        private static IEnumerable<Type> ControllerTypes() =>
            new[] { typeof(AuthController).Assembly, typeof(UserController).Assembly }
                .SelectMany(a => a.GetTypes())
                .Where(t => !t.IsAbstract && typeof(ControllerBase).IsAssignableFrom(t));

        private static IEnumerable<(string Action, ParameterInfo Parameter)> StringParameters() =>
            ControllerTypes()
                .SelectMany(t => t.GetMethods(BindingFlags.Instance | BindingFlags.Public | BindingFlags.DeclaredOnly))
                .SelectMany(m => m.GetParameters().Select(p => (Action: $"{m.DeclaringType!.Name}.{m.Name}", Parameter: p)))
                .Where(x => x.Parameter.ParameterType == typeof(string));

        [Fact]
        public void MoiThamSoChuoiCuaAction_CoMaxLengthMangMa108()
        {
            var parameters = StringParameters().ToList();
            Assert.NotEmpty(parameters);

            var missing = parameters
                .Where(x =>
                {
                    var maxLength = x.Parameter.GetCustomAttribute<MaxLengthAttribute>();
                    return maxLength is null
                        || ValidationErrorParser.Parse(maxLength.FormatErrorMessage("x")).Code != ErrorCode.FieldTooLong
                        || x.Parameter.GetCustomAttribute<DisplayAttribute>()?.Name is null;
                })
                .Select(x => $"{x.Action}({x.Parameter.Name})")
                .ToList();

            Assert.True(missing.Count == 0, "Thiếu [Display] + [MaxLength] có mã 108: " + string.Join(", ", missing));
        }

        [Fact]
        public void GuiLaiMaXacThuc_EmailQuaDai_Bao108()
            => AssertLimit(typeof(AuthController), nameof(AuthController.ResendVerificationEmail), "email", UserFieldConstants.EmailMaxLength);

        private static void AssertLimit(Type controller, string action, string parameterName, int max)
        {
            var parameter = controller.GetMethod(action)!.GetParameters().Single(p => p.Name == parameterName);
            var display = parameter.GetCustomAttribute<DisplayAttribute>()!.Name!;
            var attributes = parameter.GetCustomAttributes<ValidationAttribute>().ToList();

            Assert.Equal(max, parameter.GetCustomAttribute<MaxLengthAttribute>()!.Length);
            Assert.Null(Validate(new string('a', max), display, attributes));

            var error = Validate(new string('a', max + 1), display, attributes);
            Assert.NotNull(error);
            var (code, message) = ValidationErrorParser.Parse(error);
            Assert.Equal(ErrorCode.FieldTooLong, code);
            Assert.Equal($"{display} tối đa {max} ký tự.", message);
        }

        private static string? Validate(string value, string display, IEnumerable<ValidationAttribute> attributes)
        {
            var results = new List<ValidationResult>();
            var context = new ValidationContext(new object()) { DisplayName = display };
            return Validator.TryValidateValue(value, context, results, attributes) ? null : results[0].ErrorMessage;
        }
    }
}
