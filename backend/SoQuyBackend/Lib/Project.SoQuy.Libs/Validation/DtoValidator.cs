using System.Collections;
using System.ComponentModel.DataAnnotations;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Libs.Validation
{
    /// <summary>
    /// Kiểm tra attribute DataAnnotations của một DTO đọc tay (không qua model binding), kể cả object lồng bên trong —
    /// giống cách MVC kiểm tra DTO bind tự động. Sai → <see cref="RequestValidationException"/> (400) với mã lấy từ
    /// <c>ErrorMessage</c> của attribute đầu tiên vi phạm.
    /// </summary>
    public static class DtoValidator
    {
        /// <summary>Ném <see cref="RequestValidationException"/> khi <paramref name="dto"/> vi phạm attribute nào đó</summary>
        public static void ValidateOrThrow(object dto)
        {
            var error = FirstError(dto);
            if (error is null) return;

            var (code, message) = ValidationErrorParser.Parse(error);
            throw new RequestValidationException(code, message);
        }

        /// <summary>Thông báo (dạng thô "mã|câu") của lỗi đầu tiên; null khi hợp lệ</summary>
        public static string? FirstError(object dto)
        {
            var results = new List<ValidationResult>();
            if (!Validator.TryValidateObject(dto, new ValidationContext(dto), results, validateAllProperties: true))
                return results[0].ErrorMessage;

            // Validator không tự đi vào object lồng → kiểm tra từng thuộc tính là class DTO (không phải chuỗi / danh sách)
            foreach (var property in dto.GetType().GetProperties())
            {
                var type = property.PropertyType;
                if (!type.IsClass || type == typeof(string) || typeof(IEnumerable).IsAssignableFrom(type)) continue;
                if (property.GetIndexParameters().Length > 0) continue;

                var child = property.GetValue(dto);
                var childError = child is null ? null : FirstError(child);
                if (childError is not null) return childError;
            }

            return null;
        }
    }
}
