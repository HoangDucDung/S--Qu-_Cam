---
paths:
  - "Presentation/**"
---

# Controller & hợp đồng API

- Kế thừa `SoQuyBaseController<T>` (route `api/[controller]`, mặc định `[Authorize]`).
- Endpoint công khai: đặt `[AllowAnonymous]` trên TỪNG action. Đặt ở cấp class sẽ vô hiệu hoá `[Authorize]` của các action bên trong.
- Chỉ gọi Service; KHÔNG chạm Repository / DbContext / Manager. `UserId` lấy từ `UserContext.UserId`.
- KHÔNG `try/catch` lỗi nghiệp vụ, KHÔNG tự dựng response lỗi — `ApplicationMiddleware` lo.
- Trả DTO trực tiếp (`Ok(dto)`, `201` khi tạo, `NoContent()` khi xoá), khai báo `[ProducesResponseType]`.
- Action public có XML doc `<summary>`; có lỗi nghiệp vụ → bảng mã lỗi trong `<remarks>` (Code | Tên | Mô tả), kèm dòng `400 | 107–111`.

## Upload multipart
- Gom trường form vào một DTO (VD `UpdateAvatarDto { IFormFile? Avatar; }`) và nhận `[FromForm]` — đặt `[FromForm]` thẳng lên `IFormFile` làm hỏng Swagger.
- Kèm `[Consumes("multipart/form-data")]`, `[RequestSizeLimit]`, `[RequestFormLimits]`.

## Đổi API
- Cập nhật `mobile/lib/api/**`, `mobile/types/**`, `mobile/testing/flow/fakeBackend.ts` và test app.
