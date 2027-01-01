# Tasks: TK-01 Đăng ký, đăng nhập

**Input**: `specs/002-dang-ky-dang-nhap/` (plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md)

**Tests**: có, vì `.claude/rules/testing.md` bắt buộc test cho mỗi nhánh của Service / Manager.

Đường dẫn tính từ `backend/SoQuyBackend/`. `[P]` = làm song song được.

**Phạm vi**: chỉ backend. Việc phía app nằm ở mục "Việc phía app" trong `contracts/auth-api.md`; vì vậy không có T014, T019, T023.

## Phase 1: Setup

- [x] T001 Thêm mã 1025 `ExternalProviderUnavailable` và `DuplicateKeyException` ở `Lib/Project.SoQuy.Libs/Constants/` và `Lib/Project.SoQuy.Libs/Exceptions/DuplicateKeyException.cs`
- [x] T002 [P] Mở rộng cấu hình Google (`KeysUrl`, `Issuers`, `ClientIds`), Apple (`AppReturnUrl`) và `RefreshTokenTime` ở `Core/Project.SoQuy.Domain.Share/Config/`, `Lib/Project.SoQuy.Host.Base/Configs/`, `Config/*.json`

## Phase 2: Foundational

- [x] T003 Viết lớp kiểm ID token dùng chung (chữ ký, `iss`, `aud`, hạn, lưu khóa, lỗi mạng → 503) ở `Infrastructure/Project.SoQuy.Integration/`
- [x] T004 Chuyển `AppleService` và `GoogleService` sang lớp chung ở `Infrastructure/Integrations/`; bỏ ảnh Google
- [x] T005 [P] Test kiểm token Google và Apple ở `Tests/Project.SoQuy.Application.Tests/Integrations/`
- [x] T006 Thêm `RefreshTokenEntity.SessionId`, `RefreshTokenEntity.ReplacedByTokenId` theo data-model.md và cấu hình EF, `UserEntity.NormalizedEmail` duy nhất theo data-model.md, ở `Core/Project.SoQuy.Domain/Entities/` và `Infrastructure/Project.SoQuy.Infrastructure.MySql/Configurations/`
- [x] T007 Đổi lỗi trùng khóa 1062 thành `DuplicateKeyException` ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Context/SoQuyDbContext.cs`
- [x] T008 Xóa đăng nhập mật khẩu, OTP, 2 lớp (DTO, service, manager, hằng, test) ở `Core/`, `Presentation/SoQuy.Controller.Auth/`, `Tests/`
- [x] T009 Tạo migration `AddLoginSessions` ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Migrations/`, đọc lại Up / Down, KHÔNG áp dụng

## Phase 3: US1 - Tạo tài khoản lần đầu (P1, MVP)

**Independent Test**: `login/*` với danh tính mới không tạo gì; `register/*` tạo đúng một tài khoản.

- [x] T010 [US1] Quy tắc tìm, nối và tạo tài khoản ở `Core/Project.SoQuy.Domain/Managers/Auths/UserSoQuyManager.cs`; `UserEntity.FullName`, `UserEntity.Email`, `UserEntity.LegalAcceptedVersion` theo data-model.md
- [x] T011 [US1] `login/*` trả `requiresRegistration`, `register/*` tạo trong transaction và chịu được trùng khóa ở `Core/Project.SoQuy.Application/Services/Auths/AuthService.cs`
- [x] T012 [US1] DTO và endpoint `register/google`, `register/apple` ở `Core/Project.SoQuy.Application.Contract/DTOs/Auths/` và `Presentation/SoQuy.Controller.Auth/Controllers/AuthController.cs`
- [x] T013 [US1] Test manager và service ở `Tests/Project.SoQuy.Application.Tests/Managers/Auths/` và `Services/Auths/`

## Phase 4: US2 - Đăng nhập lại (P1)

**Independent Test**: đăng nhập hai máy cùng `userId`; làm mới token không làm mất phiên.

- [x] T015 [US2] Claim `sid`, làm mới theo phiên, chịu mất phản hồi ở `Core/Project.SoQuy.Domain/Managers/Auths/RefreshTokenManager.cs` và `AuthManager.cs`
- [x] T016 [US2] Kiểm phiên mỗi yêu cầu ở `Lib/Project.SoQuy.Host.Base/Configurations/JwtConfiguration.cs` và `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Auths/AccountStatusChecker.cs`
- [x] T017 [US2] Test phiên ở `Tests/Project.SoQuy.Application.Tests/Managers/Auths/RefreshTokenManagerTests.cs`
- [x] T018 [US2] Callback Apple cho Android ở `Presentation/SoQuy.Controller.Auth/Controllers/AuthController.cs` và `Core/Project.SoQuy.Application/Services/Auths/AuthService.cs`, kèm test

## Phase 5: US3 - Vào quỹ từ link mời (P1)

- [ ] T020 [US3] BỊ CHẶN bởi Q-01 và TV-01: xem trước lời mời theo `contracts/invitation-preview.md` ở `Presentation/SoQuy.Controller.Business/Controllers/`
- [x] T021 [US3] Test quét action ẩn danh (FR-016) ở `Tests/Project.SoQuy.Application.Tests/Validation/AnonymousEndpointTests.cs`

## Phase 6: US4 - Đăng xuất (P2)

**Independent Test**: đăng xuất máy A, máy B không đổi.

- [x] T022 [US4] Đăng xuất thu hồi cả phiên ở `Core/Project.SoQuy.Domain/Managers/Auths/RefreshTokenManager.cs`, kèm test

## Phase 7: Polish

- [x] T024 Cập nhật `CLAUDE.md` của backend
- [x] T025 Chạy `dotnet build`, `dotnet test`
- [ ] T026 Chạy tay `quickstart.md` (cần cấu hình Google / Apple thật)

## Dependencies

Phase 1 → Phase 2 → US1 → US2 → US4. US3 chờ tính năng khác, trừ T021 chạy được sau US2.

## Parallel

T002 cùng T001; T005 cùng T006. Các phần còn lại chung file nên làm tuần tự.

## Implementation Strategy

MVP là hết US1. Dừng ở mỗi phase để build và test.
