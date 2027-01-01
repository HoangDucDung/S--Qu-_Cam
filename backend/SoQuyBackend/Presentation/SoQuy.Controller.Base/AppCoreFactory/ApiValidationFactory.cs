using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.Validation;

namespace SoQuy.Controller.Base.AppCoreFactory
{
    /// <summary>
    /// Kiểm tra DTO đầu vào bằng attribute DataAnnotations của framework (<c>[ApiController]</c> tự chặn trước khi vào
    /// action) và đổi lỗi thành HTTP 400 <c>{ errorcode, message }</c> — cùng dạng lỗi với <c>ApplicationMiddleware</c>.
    /// Mã lỗi lấy từ <c>ErrorMessage</c> của attribute ("mã|câu", xem <c>ErrorMessage.Validation*</c>).
    /// </summary>
    public static class ApiValidationFactory
    {
        /// <summary>Gắn bộ dựng phản hồi 400 cho mọi controller <c>[ApiController]</c></summary>
        public static IMvcBuilder AddApiValidation(this IMvcBuilder builder)
        {
            builder.ConfigureApiBehaviorOptions(options =>
            {
                options.InvalidModelStateResponseFactory = context => ToBadRequest(context.ModelState);
            });
            return builder;
        }

        /// <summary>400 với lỗi đầu tiên của <paramref name="modelState"/></summary>
        public static BadRequestObjectResult ToBadRequest(ModelStateDictionary modelState)
        {
            var (code, message) = FirstError(modelState);
            return new BadRequestObjectResult(new { errorcode = code, message });
        }

        /// <summary>
        /// Lỗi đầu tiên có mã (attribute của DTO) được ưu tiên; chỉ có lỗi của framework (JSON hỏng, sai kiểu, thiếu body)
        /// → 106 + câu chung.
        /// </summary>
        public static (int Code, string Message) FirstError(ModelStateDictionary modelState)
        {
            var messages = modelState.Values.SelectMany(entry => entry.Errors).Select(error => error.ErrorMessage);
            foreach (var raw in messages)
            {
                var parsed = ValidationErrorParser.Parse(raw);
                if (parsed.Code != ErrorCode.InvalidRequest) return parsed;
            }

            return (ErrorCode.InvalidRequest, ErrorMessage.InvalidRequest);
        }
    }
}
