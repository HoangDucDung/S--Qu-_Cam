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
  SoQuy.Controller.Auth               Đăng ký, đăng nhập bằng Google / Apple, token
  SoQuy.Controller.Business           Hồ sơ người dùng, quỹ, văn bản pháp lý — nghiệp vụ mới đặt ở đây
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
| `auth.json` | `AuthConfig` | Khoá JWT, hạn token (`RefreshTokenTime` 10 năm: giữ đăng nhập tới khi tự đăng xuất) |
| `connection.json` | `ConnectionString` | Mật khẩu phải khớp `MYSQL_PASSWORD` trong `backend/.env` |
| `Email.json` | `EmailConfig` | SMTP; trống + Development → thư in log `[DEV EMAIL]`. Hiện chưa tính năng nào gửi thư |
| `Google.json` | `GoogleConfig` | `ClientIds` trống → từ chối MỌI token Google. Điền web client ID app đang dùng |
| `Apple.json` | `AppleConfig` | `ClientIds` = bundle ID iOS + Services ID (Android). `AppReturnUrl`: link đưa kết quả về app Android |
| `storage.json` | `StorageConfig` | Nơi lưu ảnh tải lên, giới hạn dung lượng. `MaxFundImageSizeBytes`: ảnh quỹ (10 MB); thiếu ở `Config-prod/` → mọi ảnh quỹ bị từ chối |
| `cache.json`, `elastic.json` | — | Cache, log tập trung (trống) |

User-secrets / biến môi trường `Section__Key` ghi đè file. Các file này được git theo dõi → **không** đưa bí mật production vào;
production dùng `Config-prod/` (Dockerfile chép vào image, đã gitignore, **chưa có — phải tự tạo**).

## Xác thực (Auth API, `/api/Auth`)

| Endpoint | Việc |
|---|---|
| `login/google`, `login/apple` | Một luồng: có tài khoản → token; chưa có → tạo ngay (tên nhà cung cấp, trống → "Thành viên mới"; ghi điều khoản hiện hành) rồi token, `isNewAccount = true`. Gọi trùng chỉ tạo một tài khoản. Apple gửi kèm `fullName` lần đầu |
| `login/apple/callback` | Apple gọi trong luồng Android → 302 về app. Không đăng nhập, không lưu |
| `refresh-token` | Xoay vòng refresh token trong cùng phiên |
| `logout` | Thu hồi phiên của máy đó, có hiệu lực ngay |

- CHỈ Google và Apple; không có mật khẩu, OTP, 2 lớp. Chưa điền cấu hình thì không ai đăng nhập được, kể cả trên máy phát triển.
- ID token: kiểm chữ ký, `iss`, `aud` ∈ `ClientIds`, hạn, nonce (Apple) bằng lớp chung ở `Project.SoQuy.Integration`.
  Không lấy được khoá của nhà cung cấp → 503 / 1025.
- Nhận ra người dùng theo `(provider, sub)`; email chỉ dùng để nối tài khoản khi đã xác minh.
- Mỗi lần đăng nhập là một phiên (`RefreshTokenEntity.SessionId`, claim `sid`), kiểm ở mỗi yêu cầu có token.
- `[AllowAnonymous]` đặt trên TỪNG action; thêm endpoint ẩn danh → cập nhật `AnonymousEndpointTests`.

Chi tiết: `specs/002-dang-ky-dang-nhap/contracts/auth-api.md`.

## Business API

- `User`: hồ sơ, ảnh đại diện, đồng ý điều khoản, xoá tài khoản. Xoá tài khoản phải xoá luôn dữ liệu của mọi tính năng mới.
- `Funds`: tạo, xem, sửa, ảnh, xóa quỹ tạo nhầm. Người ngoài quỹ nhận 404 / 3132. Thao tác ghi nào chạm quỹ, thành viên, thu chi: mở
  transaction → `IFundRepository.GetForUpdateAsync` là câu đọc ĐẦU TIÊN → kiểm bằng `IFundManager` → ghi kèm nhật ký → commit một lần.
  Lịch sử trỏ tới `FundMembers.Id`, không trỏ tới tài khoản. Quy tắc cho tính năng sau: `specs/001-tao-sua-quy/contracts/fund-domain.md`.
- `Legal/{terms|privacy}?lang=vi|en`: HTML công khai. Đổi nội dung cần hỏi lại người dùng → đổi `LegalConstants.CurrentVersion`
  CÙNG `LEGAL_VERSION` ở app.
- Ảnh: `IFileStorage.SaveAsync(StorageArea, ownerId, …)`, phục vụ ở `/media/<khoá>`. `ownerId` lấy từ token, không từ client;
  riêng ảnh quỹ là `fundId`, chỉ dùng sau khi xác nhận người gọi là chủ quỹ.

Tài liệu API: ReDoc ở `/docs`.

## Quy ước — `.claude/rules/`

`coding-conventions.md` luôn áp dụng; các file khác tự nạp theo đường dẫn đang sửa: `services-managers.md`, `controllers-api.md`,
`data-efcore.md`, `mapping-automapper.md`, `input-validation.md`, `api-performance.md`, `testing.md`.
