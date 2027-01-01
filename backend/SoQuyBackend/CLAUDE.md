# CLAUDE.md — Backend Sổ Quỹ

Hai API ASP.NET Core (.NET 10) độc lập, chung Core và Infrastructure, theo Clean Architecture / DDD.

## Lệnh

```bash
dotnet build
dotnet test
dotnet test Tests/Project.SoQuy.Application.Tests --filter "FullyQualifiedName~UserServiceTests"
dotnet run --project Presentation/SoQuy.Controller.Auth --launch-profile http       # 5362 (https 7301)
dotnet run --project Presentation/SoQuy.Controller.Business --launch-profile http   # 5377 (https 7143)
dotnet ef migrations add <Ten> --project Infrastructure/Project.SoQuy.Infrastructure.MySql --startup-project Presentation/SoQuy.Controller.Auth
```

MySQL: `docker compose up -d` từ `backend/` (cổng máy 3307). Auth API tự `Migrate()` khi khởi động → chạy Auth trước Business.

## Cấu trúc

```
Core/
  Project.SoQuy.Domain                Entity, Manager, interface repository / tích hợp, model miền
  Project.SoQuy.Domain.Share          Enum, hằng, interface cấu hình, UserContext
  Project.SoQuy.Application           Service, SoQuyAutoMapper, Legal/Documents (văn bản pháp lý)
  Project.SoQuy.Application.Contract  Interface service, DTO
Infrastructure/
  Project.SoQuy.Infrastructure.MySql  DbContext, cấu hình EF, repository, migration
  Project.SoQuy.Integration           Lớp cơ sở cho tích hợp ngoài
  Integrations/…Integration.{Google,Apple,Email}
Lib/
  Project.SoQuy.Host.Base             Middleware, JWT, NLog, nạp cấu hình, kiểm tra DTO
  Project.SoQuy.Libs                  ILazyloadProvider, exception, HTTP client, mã lỗi
  Project.SoQuy.Cache                 Cache
Presentation/
  SoQuy.Controller.Base               SoQuyBaseController<T>
  SoQuy.Controller.Auth               Đăng ký, đăng nhập, OTP, 2 lớp, token
  SoQuy.Controller.Business           Hồ sơ người dùng, văn bản pháp lý — nghiệp vụ mới đặt ở đây
Tests/Project.SoQuy.Application.Tests xUnit + Moq
```

Phụ thuộc: `Presentation → Application → Domain ← Infrastructure`.

## Mẫu chính

- **DI lười**: controller / service nhận `ILazyloadProvider`, lấy phụ thuộc bằng `LazyGetRequiredService<T>()`.
- **Lớp cơ sở**: `SoQuyBaseController<T>` (`UserContext`, `Logger`, mặc định `[Authorize]`), `SoQuyServiceBase<T>` (`Mapper`, `Logger`).
- **Đăng ký DI** trong factory, không viết thẳng ở `Program.cs`: `DomainFactory`, `ServiceFactory`, `MySqlFactory`, `AppCoreFactory`.
- **Map**: mọi map ở `SoQuyAutoMapper.cs`; service chỉ gọi `Mapper.Map(...)`.
- **Lỗi**: ném `AuthException` (401) / `BusinessException` (422 hoặc mã truyền vào) → `ApplicationMiddleware` trả `{ errorcode, message }`.

| HTTP | Ý nghĩa |
|---|---|
| 200 | DTO trực tiếp |
| 400 | Sai attribute của DTO — mã 106–111 |
| 401 / 403 | Token sai, hết hạn / sai quyền |
| 422 | Lỗi nghiệp vụ |

## Cấu hình — `Config/`

| File | Mục | Ghi chú |
|---|---|---|
| `auth.json` | `AuthConfig` | Khoá JWT, hạn token |
| `connection.json` | `ConnectionString` | Mật khẩu phải khớp `MYSQL_PASSWORD` trong `backend/.env` |
| `Email.json` | `EmailConfig` | SMTP; trống + Development → mã in log `[DEV EMAIL]` |
| `Google.json`, `Apple.json` | `GoogleConfig`, `AppleConfig` | Chưa điền |
| `storage.json` | `StorageConfig` | Nơi lưu ảnh tải lên, giới hạn dung lượng |
| `cache.json`, `elastic.json` | — | Cache, log tập trung (trống) |

User-secrets / biến môi trường `Section__Key` ghi đè file. Các file này được git theo dõi → **không** đưa bí mật production vào;
production dùng `Config-prod/` (Dockerfile chép vào image, đã gitignore, **chưa có — phải tự tạo**).

## Xác thực (Auth API, `/api/Auth`)

| Endpoint | Việc |
|---|---|
| `register` → `verify-email` / `resend-verification-email` | Đăng ký, xác thực email bằng OTP |
| `login` | Email hoặc tên đăng nhập + mật khẩu. Bật 2 lớp → trả `requiresTwoFactor` + `email`, gửi mã |
| `verify-2fa-login` | `{ email, code }` → token |
| `enable-2fa`, `confirm-enable-2fa` | Bật 2 lớp (app chưa có màn bật) |
| `login/google`, `login/apple` | Tìm theo email, chưa có thì tạo tài khoản |
| `refresh-token` | Xoay vòng refresh token |
| `forgot-password` → `forgot-password/verify` | Đặt lại mật khẩu bằng OTP |
| `change-password`, `logout` | Cần đăng nhập |

Apple: kiểm chữ ký, `iss`, `aud` ∈ `AppleConfig:ClientIds`, hạn, nonce.

## Business API

- `User`: hồ sơ, ảnh đại diện, đồng ý điều khoản, xoá tài khoản. Xoá tài khoản phải xoá luôn dữ liệu của mọi tính năng mới.
- `Legal/{terms|privacy}?lang=vi|en`: HTML công khai. Đổi nội dung cần hỏi lại người dùng → đổi `LegalConstants.CurrentVersion`
  CÙNG `LEGAL_VERSION` ở app.
- Ảnh: `IFileStorage.SaveAsync(StorageArea, ownerId, …)`, phục vụ ở `/media/<khoá>`. `ownerId` lấy từ token, không từ client.

Tài liệu API: ReDoc ở `/docs`.

## Quy ước — `.claude/rules/`

`coding-conventions.md` luôn áp dụng; các file khác tự nạp theo đường dẫn đang sửa: `services-managers.md`, `controllers-api.md`,
`data-efcore.md`, `mapping-automapper.md`, `input-validation.md`, `api-performance.md`, `testing.md`.
