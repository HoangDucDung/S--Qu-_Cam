---
paths:
  - "Core/Project.SoQuy.Application.Contract/DTOs/**"
  - "Core/Project.SoQuy.Domain.Share/Constants/**"
  - "Presentation/**"
  - "Infrastructure/Project.SoQuy.Infrastructure.MySql/Configurations/**"
  - "Lib/Project.SoQuy.Libs/**"
---

# Kiểm tra dữ liệu đầu vào — API trả 400 kèm mã

Mọi giá trị người dùng gửi lên bị chặn ở API theo đúng độ dài cột, KỂ CẢ khi app đã chặn. App giữ CÙNG số (`mobile/constants/fieldLimits.ts`).

- Độ dài / khoảng là hằng trong `Domain.Share/Constants/` (VD `UserFieldConstants`), dùng chung cho DTO và `HasMaxLength`.
- Mỗi trường DTO: `[Display(Name = "Tên tiếng Việt")]` + attribute DataAnnotations; `ErrorMessage` lấy mẫu có mã ở `ErrorMessageValidation.cs`:

  | Mã | Dùng cho |
  |---|---|
  | 106 | Body không đọc được (tự sinh) |
  | 107 | `[Required]` |
  | 108 | `[MaxLength]` trên chuỗi |
  | 109 | `[MinLength]` |
  | 110 | `[EmailAddress]`, `[RegularExpression]`, `[EnumDataType]` |
  | 111 | `[Range]`, `[MaxLength]` trên danh sách |

  ```csharp
  [Display(Name = "Họ và tên")]
  [Required(ErrorMessage = ErrorMessage.ValidationRequired)]
  [MaxLength(UserFieldConstants.FullNameMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
  public string FullName { get; set; } = string.Empty;
  ```
- Tham số chuỗi ở query / route cũng gắn `[Display]` + `[MaxLength]`.
- JSON đọc tay từ form → `DtoValidator.ValidateOrThrow(dto)`.
- Luật phụ thuộc dữ liệu khác (quyền, trạng thái…) ở Service / Manager với mã 3xxx.
- `DtoValidationTests` và `ActionParameterValidationTests` quét mọi DTO / tham số, thiếu attribute có mã là đỏ.
