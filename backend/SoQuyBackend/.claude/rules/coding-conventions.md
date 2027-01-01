# Quy ước viết code backend (luôn áp dụng)

- Phản hồi, tài liệu, comment, XML doc, thông điệp lỗi: **tiếng Việt** có dấu. Tên type / method / biến / file: **tiếng Anh**.

## Tầng
- `Presentation → Application → Domain ← Infrastructure`. Domain không tham chiếu tầng khác; Application chỉ thấy Infrastructure
  qua interface ở Domain.
- Controller chỉ gọi Service. Service: Manager → Repository → commit → map DTO. Manager không commit, không map DTO, không biết HTTP.
- Application KHÔNG `using Microsoft.EntityFrameworkCore` / `Microsoft.AspNetCore.Identity`.

## Đặt tên & vị trí
| Loại | Vị trí | Tên |
|---|---|---|
| DTO | `Core/…Application.Contract/DTOs/<nhóm>/` | `XxxDto` |
| Interface service / Service | `…Application.Contract/Services/<nhóm>/` / `…Application/Services/<nhóm>/` | `IXxxService` / `XxxService` |
| Entity | `…Domain/Entities/` | `XxxEntity` |
| Manager | `…Domain/Managers/<nhóm>/` | `XxxManager` + `IXxxManager` |
| Interface repository / Repository | `…Domain/Repositories/<nhóm>/` / `…Infrastructure.MySql/Repositories/<nhóm>/` | `IXxxRepository` / `XxxRepository` |
| Tích hợp ngoài | `Infrastructure/Integrations/Project.SoQuy.Integration.<Tên>/` | interface ở `Domain/Integrations/` |
| Enum / hằng | `…Domain.Share/Enums/<nhóm>/` / `Constants/<nhóm>/` | `Xxx` / `XxxConstants` |
| Test | `Tests/Project.SoQuy.Application.Tests/` (cây giống mã nguồn) | `XxxTests` |

- Mã lỗi + thông điệp (`ErrorCode*`, `ErrorMessage*`) ở `Lib/Project.SoQuy.Libs/Constants/`. Libs KHÔNG dùng được enum / hằng của Domain.Share.
- Class implement là `internal sealed`; interface, DTO, entity là `public`.
- Method bất đồng bộ có hậu tố `Async`, truyền `CancellationToken` xuống mọi tầng. Cấm `.Result` / `.Wait()`.
- **Một file — một type**, tên file = tên type (kể cả DTO, enum, record). Type generic trùng tên → `Tên{T}.cs`.

## Comment interface
- Interface và MỌI method của nó có `/// <summary>`: làm gì, tác dụng phụ (commit, gửi email, xoá tệp…), mã lỗi ném ra.
- Doc viết ở interface, class implement không chép lại. Đổi hành vi → sửa doc cùng lúc.

## DI
- `private IXxx Xxx => _lazyloadProvider.LazyGetRequiredService<IXxx>();` — không constructor injection service cụ thể.
- Đăng ký ở `ServiceFactory`, `DomainFactory`, `MySqlFactory`, `<Tên>Factory` của tích hợp, `AppCoreFactory`.

## Lỗi
- Nghiệp vụ: `BusinessException` (422 hoặc mã HTTP truyền vào); xác thực: `AuthException` (401). Không trả `null` để báo lỗi.
- Mã lấy từ hằng, số trống kế tiếp trong dải: Auth 1000–1999, Business 3000–3999, System 5000+.
- Mã mà app hiển thị → cập nhật `mobile/constants/errorCode.ts`, `errorMessage.ts`, `lib/i18n/en.ts`.

## Bảo mật & phạm vi
- `UserId` luôn lấy từ JWT (`UserContext.UserId`), KHÔNG nhận từ body / query.
- Không đưa bí mật production vào file được git theo dõi.
- Giữ nguyên CRLF / LF và BOM; không format hàng loạt; không commit khi chưa được yêu cầu.
- KHÔNG chạy `dotnet ef database update` hay sửa dữ liệu DB khi chưa hỏi.
- Xong việc: `dotnet build` + `dotnet test` cùng pass.
