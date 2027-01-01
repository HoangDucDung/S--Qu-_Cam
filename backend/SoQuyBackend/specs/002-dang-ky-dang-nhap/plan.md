# Implementation Plan: TK-01 Đăng ký, đăng nhập (backend)

**Branch**: `002-dang-ky-dang-nhap` (tên tính năng; git đang ở `main`) | **Date**: 2027-01-01 | **Spec**: [spec.md](./spec.md)

## Summary

Người dùng đăng ký và đăng nhập bằng Google hoặc Apple trong một luồng, không có mật khẩu. Phần lớn nền đã có; kế hoạch này sửa chỗ
lệch với spec thay vì viết mới:

- **Cập nhật 2027-01-01 (lần 2)**: không có bước xác nhận. `login/google`, `login/apple` tạo tài khoản ngay khi chưa có, đặt tên tạm
  "Thành viên mới" khi thiếu tên, ghi phiên bản điều khoản hiện hành và trả `isNewAccount`. `register/*` bị xóa (R1).
- Nhận ra người dùng theo mã định danh của Google / Apple; email chỉ dùng để nối khi đã xác minh.
- Kiểm ID token Google đúng ứng dụng. Hiện thiếu bước này nên **có thể bị chiếm tài khoản**.
- Mỗi máy là một phiên riêng: đăng xuất có hiệu lực ngay và không ảnh hưởng máy khác.
- Thêm đường nhận kết quả để Apple chạy được trên Android.
- **Xóa hẳn** đăng nhập bằng mật khẩu, OTP email và 2 lớp ở máy chủ. Phần app không thuộc kế hoạch này.

Xem trước lời mời (US3) chỉ chốt hợp đồng, vì chưa có bảng quỹ và lời mời.

## Technical Context

**Language/Version**: C# / .NET 10

**Primary Dependencies**: ASP.NET Core, ASP.NET Core Identity, EF Core 10, AutoMapper, `System.IdentityModel.Tokens.Jwt`. Không thêm gói

**Storage**: MySQL 8.4 qua `MySql.EntityFrameworkCore`; một migration, không có bảng mới

**Testing**: xUnit + Moq, không dùng DB hoặc HTTP thật; kịch bản song song chạy tay trên MySQL

**Target Platform**: Máy chủ Linux (Docker); app iOS và Android

**Project Type**: Web service, hai API (Auth 5362, Business 5377)

**Performance Goals**: Đăng nhập không gọi Google / Apple khi khóa công khai còn trong bộ nhớ. Kiểm phiên không thêm lượt truy vấn nào
mỗi yêu cầu (gộp vào truy vấn trạng thái đang có)

**Constraints**: Chờ Google / Apple tối đa 10 giây. Không lưu gì khi người dùng hủy ở Google / Apple. Không ghi ID token vào log

**Scale/Scope**: 1 endpoint mới (callback Apple), 4 endpoint đổi hành vi, 12 endpoint bị xóa (gồm `register/*`), 1 migration. Mục tiêu số người dùng chưa có trong spec; thiết kế không phụ thuộc

Không còn mục NEEDS CLARIFICATION.

## Constitution Check

`.specify/memory/constitution.md` còn là **mẫu trống**, nên không có nguyên tắc nào để đối chiếu. Dùng `CLAUDE.md` và
`.claude/rules/` làm cổng thay thế.

| Cổng | Trước thiết kế | Sau thiết kế |
|---|---|---|
| Phụ thuộc `Presentation → Application → Domain ← Infrastructure` | Đạt | Đạt. Trùng khóa được đổi thành `DuplicateKeyException` ở Infrastructure |
| Manager không commit, không biết HTTP | Đạt | Đạt. Transaction do Service giữ; Identity tự lưu là ngoại lệ có sẵn |
| `[AllowAnonymous]` trên từng action | **Đang vi phạm** | Đạt, có test quét |
| DTO có `[Display]` và mã lỗi 107–111 | Đạt | Đạt. Callback của Apple trả 302 thay vì 400, xem bên dưới |
| Mã lỗi lấy số trống kế tiếp | Đạt | Đạt: 1025 |
| `UserId` lấy từ token | Đạt | Đạt |
| Tham số mới không làm vỡ app cũ | Đạt | **Lệch có lý do**, xem bên dưới |
| Xóa tài khoản xóa đủ dữ liệu | Đạt | Đạt, không có bảng mới |
| Không đưa bí mật vào git | Đạt | Đạt. Client ID không phải bí mật |

Kết luận: qua cổng, với hai điểm lệch ở phần Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/002-dang-ky-dang-nhap/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── auth-api.md
│   └── invitation-preview.md
├── checklists/requirements.md
└── tasks.md                 # do /speckit-tasks tạo
```

### Source Code (từ `backend/SoQuyBackend/`)

```text
Core/
├── Project.SoQuy.Domain.Share/
│   ├── Config/IGoogleConfig.cs, IAppleConfig.cs, IAuthConfig.cs      # sửa
│   └── Models/Auths/IAccountStatusChecker.cs                         # sửa: kiểm cả phiên
├── Project.SoQuy.Domain/
│   ├── Entities/Auths/RefreshTokenEntity.cs                          # sửa: SessionId, ReplacedByTokenId
│   ├── Managers/Auths/UserSoQuyManager.cs, RefreshTokenManager.cs, AuthManager.cs   # sửa (+ interface)
│   ├── Models/Auths/ExternalIdentity.cs                              # mới: provider, sub, email, tên
│   ├── Models/Integrations/                                          # khóa công khai dùng chung; bỏ Picture
│   └── Repositories/Auths/IRefreshTokenRepository.cs                 # sửa: thu hồi theo phiên
├── Project.SoQuy.Application.Contract/
│   ├── DTOs/Auths/AppleCallbackDto.cs                                # mới; RegisterGoogleDto, RegisterAppleDto xóa (lần 2)
│   ├── DTOs/Auths/LoginGoogleDto.cs, LoginAppleDto.cs, AuthResponseDto.cs           # sửa: `fullName` Apple, `isNewAccount`
│   └── Services/Auths/IAuthService.cs                                # sửa
└── Project.SoQuy.Application/Services/Auths/AuthService.cs           # sửa
Infrastructure/
├── Project.SoQuy.Integration/                                        # mới: lớp kiểm ID token dùng chung
├── Integrations/…Google/, …Apple/                                    # sửa: dùng lớp chung
└── Project.SoQuy.Infrastructure.MySql/
    ├── Configurations/Auths/, Configurations/MySqlConfiguration.cs   # sửa: email duy nhất, index phiên
    ├── Context/SoQuyDbContext.cs                                     # sửa: đổi lỗi 1062
    ├── Repositories/Auths/AccountStatusChecker.cs, RefreshTokenRepository.cs        # sửa
    └── Migrations/…_AddLoginSessions.cs                              # mới
Lib/
├── Project.SoQuy.Host.Base/Configs/, Configurations/JwtConfiguration.cs             # sửa: kiểm sid
└── Project.SoQuy.Libs/Constants/, Exceptions/DuplicateKeyException.cs               # mã 1025; exception mới
Presentation/
└── SoQuy.Controller.Auth/Controllers/AuthController.cs               # sửa
Config/auth.json, Google.json, Apple.json                             # sửa
Tests/Project.SoQuy.Application.Tests/                                # cây giống mã nguồn

```

**Structure Decision**: Giữ nguyên các project hiện có. Đăng nhập nằm ở Auth API; xem trước lời mời sẽ nằm ở Business API.

## Thứ tự làm

Mỗi bước build được và test pass trước khi sang bước sau.

1. **Kiểm ID token** (R3): lớp chung, cấu hình Google, mã 1025. Làm trước vì bịt lỗ hổng và tách rời được.
2. **Dữ liệu** (R2, R5, R6): entity, cấu hình EF, migration, `DuplicateKeyException`.
3. **Tạo tài khoản và đăng nhập lại** (US1, US2): quy tắc tìm tài khoản, bỏ ảnh Google. Lần 2: `login/*` tạo tài khoản, xóa `register/*`.
4. **Phiên theo máy** (US2, US4): `sid`, làm mới, đăng xuất, kiểm phiên.
5. **Xóa mật khẩu và chỉnh quyền** (R7, R8): bỏ endpoint, mã và test cũ; `[AllowAnonymous]` từng action; test quét.
6. **Apple trên Android** (R4): callback, cấu hình.
7. **Tài liệu**: `CLAUDE.md` của backend. Việc phía app: xem cuối `contracts/auth-api.md`, người làm mobile thực hiện.
9. **Xem trước lời mời** (US3): **bị chặn** tới khi có Q-01 và TV-01.

Test cũ cần viết lại vì hành vi đổi: `AuthServiceAppleTests`, `AuthServiceGoogleAvatarTests`, `AppleServiceTests`, `RefreshTokenManagerTests`.

## Rủi ro và phụ thuộc

- **Phát hành cùng app**: app cũ gọi các endpoint đã xóa (gồm `register/*`) và chờ `requiresRegistration`.
- **Không có Google / Apple thì không đăng nhập được**, kể cả trên máy phát triển.
- **Migration tự chạy** khi Auth API khởi động: kiểm email trùng trước, xem [data-model.md](./data-model.md).
- **Mọi máy phải làm mới token một lần** sau khi lên bản mới. App tự làm, người dùng không thấy.
- **Cấu hình ngoài mã nguồn**: Google client ID, Apple Services ID, tên miền HTTPS. Chưa có thì không kiểm được với tài khoản thật.
- **Pháp lý**: cần người có chuyên môn xem việc không hỏi tuổi và cách đồng ý điều khoản bằng cách bấm tiếp tục trước khi phát hành
  (theo spec).

## Đã chốt

- Chỉ đăng nhập bằng Google và Apple, xóa hẳn mật khẩu (Vân, 2027-01-01).
- Phiên không dùng được giữ tới 10 năm, theo FR-011 (R6).
- Bỏ bước xác nhận; đồng ý điều khoản bằng dòng chữ có link ở màn đăng nhập (Vân, 2027-01-01, lần 2).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| `login/*` đổi phản hồi với app cũ (bỏ `requiresRegistration`, thêm `isNewAccount`) | FR-010 đòi báo tài khoản mới ngay khi vào app | Giữ `requiresRegistration` cùng `register/*` cần hai lượt gọi cho một việc. App chưa có bản phát hành nên đổi lúc này rẻ nhất |
| Callback Apple luôn trả 302, không trả 400 | Người dùng đang ở trong trình duyệt, cần được đưa về app | Trả JSON 400 làm người dùng kẹt ở trang trắng |
