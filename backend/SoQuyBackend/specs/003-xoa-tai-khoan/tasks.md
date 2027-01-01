# Tasks: TK-05 Xóa tài khoản (backend)

**Input**: `specs/003-xoa-tai-khoan/` ([plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md))

**Điều kiện tiên quyết**: [001-tao-sua-quy](../001-tao-sua-quy/plan.md) phải **xong trước**: bảng `Funds`, `FundMembers`, `FundAuditLogs`, migration `AddFunds`, `FundManager`, `IFundRepository.GetForUpdateAsync` và bước tạm trong `AccountDeletionRepository`. 003 chỉ sửa các file đó, không tạo lại.

**Tests**: có, vì `.claude/rules/testing.md` bắt buộc test từng nhánh của Service / Manager. Viết test ngay sau phần mã tương ứng, như TK-01. Không dùng DB hoặc HTTP thật.

**Phạm vi**: chỉ backend, gồm trang web do Business API phục vụ. Việc phía app nằm ở mục "Việc phía app" của [account-deletion-api.md](./contracts/account-deletion-api.md#việc-phía-app) và [auth-api-changes.md](./contracts/auth-api-changes.md#việc-phía-app).

## Quy ước

- Đường dẫn tính từ `backend/SoQuyBackend/`. `Tests/…` là `Tests/Project.SoQuy.Application.Tests/`.
- `[P]`: làm song song được với các task `[P]` cạnh nó (khác file, không chờ nhau). `[USn]`: user story trong spec.md.
- **HỎI**: phải được người dùng đồng ý trước khi chạy, vì chạm DB thật hoặc tài khoản Google / Apple thật.
- **CHẶN**: chờ người dùng cung cấp thứ ghi trong task; các task khác không phải chờ.
- Ràng buộc của từng trường chỉ nằm ở data-model.md; task dẫn bằng `Entity.Field`.
- Mỗi phase kết thúc bằng `dotnet build` và `dotnet test` cùng pass. Không commit khi chưa được yêu cầu.

---

## Phase 1: Setup

- [X] T001 Kiểm 001 đã xong: có `Core/Project.SoQuy.Domain/Entities/Funds/`, `Core/Project.SoQuy.Domain/Managers/Funds/FundManager.cs`, `Infrastructure/Project.SoQuy.Infrastructure.MySql/Migrations/*_AddFunds.cs`; `dotnet build` và `dotnet test` pass. Thiếu thì dừng, không tự làm phần của 001
- [X] T002 [P] Tạo enum ở `Core/Project.SoQuy.Domain.Share/Enums/AccountDeletions/`: `AccountDeletionStatus.cs`, `AccountDeletionSource.cs`, `DeletionCleanupSteps.cs` (`[Flags]`) với giá trị ở data-model.md `AccountDeletionRequestEntity.Status`, data-model.md `AccountDeletionRequestEntity.Source`, data-model.md `AccountDeletionRequestEntity.FailedSteps`; `FundDeletionAction.cs` theo mục "Xếp loại quỹ"; `AppPlatform.cs` (1 iOS, 2 Android) theo contracts/account-deletion-api.md
- [X] T003 [P] Tạo `Core/Project.SoQuy.Domain.Share/Constants/AccountDeletions/AccountDeletionConstants.cs` theo mục "Giới hạn" của data-model.md, thêm `ClientIdMaxLength` và `TokenHashLength` lấy từ data-model.md `AccountDeletionVerificationEntity.ClientId` và data-model.md `AccountDeletionVerificationEntity.TokenHash`
- [X] T004 [P] Thêm 3139 `IdentityVerificationFailed`, 3140 `DeletionVerificationExpired`, 3141 `FundDecisionsOutdated` kèm thông điệp ở `Lib/Project.SoQuy.Libs/Constants/ErrorCode/ErrorCodeBusiness.cs` và `Lib/Project.SoQuy.Libs/Constants/ErrorMessage/ErrorMessageBusiness.cs`
- [X] T005 Thêm cấu hình theo mục 4 của contracts/deletion-integration.md: `IAccountDeletionConfig.cs` (mới), `IGoogleConfig.cs`, `IAppleConfig.cs` ở `Core/Project.SoQuy.Domain.Share/Config/`; `AccountDeletionConfig.cs` (mới), `GoogleConfig.cs`, `AppleConfig.cs`, `ConfigKeyConstant.cs`, `AppGetSectionConfigure.cs` ở `Lib/Project.SoQuy.Host.Base/Configs/`; `Presentation/SoQuy.Controller.Base/Constants/ConfigJsonName.cs`; `Config/AccountDeletion.json` (mới, khóa chỉ dùng cho máy phát triển), `Config/Google.json`, `Config/Apple.json` (bí mật để trống). Nạp ở `Presentation/SoQuy.Controller.Business/Program.cs`; `EncryptionKey` thiếu hoặc không đủ 32 byte → Business API không khởi động. Auth API không mã hóa gì nên không cần khóa này
- [X] T006 Test cấu hình (khóa thiếu, sai base64, sai độ dài; địa chỉ token và thu hồi mặc định; bí mật trong file đang trống) ở `Tests/Project.SoQuy.Application.Tests/Integrations/AccountDeletionConfigTests.cs`, `GoogleConfigTests.cs`, `AppleConfigTests.cs`; chép `Config/AccountDeletion.json` vào thư mục test ở `Tests/Project.SoQuy.Application.Tests/Project.SoQuy.Application.Tests.csproj`

---

## Phase 2: Foundational

**Mục đích**: bước 1 và 2 trong "Thứ tự làm" của plan.md. Mọi story đều cần.

### Đổi mã và thu hồi quyền (R2, R3)

- [X] T007 Tạo `Core/Project.SoQuy.Domain/Models/Integrations/ProviderGrant.cs` (`Subject`, `ClientId`, refresh token có thể `null`) và khai báo `ExchangeCodeAsync`, `RevokeTokenAsync` ở `Core/Project.SoQuy.Domain/Integrations/Google/IGoogleService.cs`, `Core/Project.SoQuy.Domain/Integrations/Apple/IAppleService.cs`. Mã sai → `null`; lỗi mạng, quá 10 giây hoặc thiếu khóa bí mật → 503 / 1025. Giữ `IAppleService.RevokeAsync` cũ tới T062
- [X] T008 [P] Cài đặt ở `Infrastructure/Integrations/Project.SoQuy.Integration.Google/Services/GoogleService.cs`, `GoogleFactory.cs` (HttpClient riêng, gửi dạng form) và `Core/Project.SoQuy.Domain/Models/Integrations/Google/GoogleTokenResponse.cs`: `client_id` là `ClientIds` đầu tiên, `redirect_uri` rỗng cho app và `WebOrigin` cho web, kiểm ID token bằng lớp có sẵn
- [X] T009 [P] Cài đặt ở `Infrastructure/Integrations/Project.SoQuy.Integration.Apple/Services/AppleService.cs`: nơi gọi truyền `client_id` và `redirect_uri`; kiểm `aud` của ID token đúng `client_id` đó và kiểm nonce; thu hồi bằng đúng `client_id` đã lưu; tách phần ký client secret để dùng chung với hàm cũ
- [X] T010 [P] Test đổi mã và thu hồi Google (đúng, mã sai, không có refresh token, thiếu `ClientSecret`, lỗi mạng, quá giờ, `redirect_uri` của app và web) ở `Tests/Project.SoQuy.Application.Tests/Integrations/GoogleServiceTests.cs`, dùng `HttpMessageHandler` giả như `AppleServiceTests`
- [X] T011 [P] Test đổi mã và thu hồi Apple (bundle ID, Services ID, sai nonce, `aud` khác `client_id`, thiếu khóa riêng, thu hồi lặp lại vẫn đạt) ở `Tests/Project.SoQuy.Application.Tests/Integrations/AppleServiceTests.cs`
- [ ] T012 **HỎI, CHẶN** (cần `ClientSecret` của Google, tài khoản Google thật, bản app development bật `offlineAccess`): gọi thẳng địa chỉ token của Google bằng `serverAuthCode` lấy trên iOS và Android để biết có trả refresh token khi người dùng đã cấp quyền từ trước, theo kịch bản 3 của `specs/003-xoa-tai-khoan/quickstart.md`. Không ghi mã hoặc token ra file, log. iOS không trả → dừng, báo người dùng xem lại R3. Làm càng sớm càng tốt, trước T037

### Dữ liệu

- [X] T013 [P] Viết `Lib/Project.SoQuy.Libs/Helpers/AesGcmText.cs`: AES-256-GCM, nonce ngẫu nhiên mỗi lần, dữ liệu bị sửa hoặc sai khóa → lỗi rõ ràng, không trả chuỗi rác
- [X] T014 [P] Tạo ba entity ở `Core/Project.SoQuy.Domain/Entities/`, kế thừa `BaseEntity`, không navigation tới `UserEntity`, mọi mốc thời gian do nơi gọi gán (UTC), theo data-model.md:
  - `Core/Project.SoQuy.Domain/Entities/AccountDeletions/AccountDeletionRequestEntity.cs`: data-model.md `AccountDeletionRequestEntity.Id`, `AccountDeletionRequestEntity.UserId`, `AccountDeletionRequestEntity.PendingUserId`, `AccountDeletionRequestEntity.Status`, `AccountDeletionRequestEntity.Source`, `AccountDeletionRequestEntity.RequestedAt`, `AccountDeletionRequestEntity.ScheduledDeletionAt`, `AccountDeletionRequestEntity.CancelledAt`, `AccountDeletionRequestEntity.DataDeletedAt`, `AccountDeletionRequestEntity.CompletedAt`, `AccountDeletionRequestEntity.RequestEmailSentAt`, `AccountDeletionRequestEntity.CompletionEmailSentAt`, `AccountDeletionRequestEntity.CleanupPayload`, `AccountDeletionRequestEntity.NextAttemptAt`, `AccountDeletionRequestEntity.AttemptCount`, `AccountDeletionRequestEntity.LeaseUntil`, `AccountDeletionRequestEntity.FailedSteps`
  - `Core/Project.SoQuy.Domain/Entities/AccountDeletions/AccountDeletionVerificationEntity.cs`: data-model.md `AccountDeletionVerificationEntity.UserId`, `AccountDeletionVerificationEntity.TokenHash`, `AccountDeletionVerificationEntity.Source`, `AccountDeletionVerificationEntity.Provider`, `AccountDeletionVerificationEntity.ClientId`, `AccountDeletionVerificationEntity.ProviderToken`, `AccountDeletionVerificationEntity.ExpiresAt`, `AccountDeletionVerificationEntity.RequestId`
  - `Core/Project.SoQuy.Domain/Entities/Funds/FundOwnerTransferEntity.cs`: data-model.md `FundOwnerTransferEntity.FundId`, `FundOwnerTransferEntity.FromMemberId`, `FundOwnerTransferEntity.ToMemberId`, `FundOwnerTransferEntity.TransferredAt`, `FundOwnerTransferEntity.SeenAt`
- [X] T015 Cấu hình EF cho mọi trường ở T014 theo data-model.md: độ dài, NULL, index, FK và `CASCADE`, không FK tới `AspNetUsers`, ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Configurations/AccountDeletions/AccountDeletionRequestEntityConfiguration.cs`, `AccountDeletionVerificationEntityConfiguration.cs`, `Configurations/Funds/FundOwnerTransferEntityConfiguration.cs`; query filter xóa mềm như bảng của 001; thêm ba `DbSet` ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Context/SoQuyDbContext.cs`. data-model.md `AccountDeletionRequestEntity.PendingUserId` là cột sinh STORED + UNIQUE
- [X] T016 [P] Test `AesGcmText` (khứ hồi tiếng Việt, hai lần mã hóa khác nhau, sai khóa, dữ liệu bị sửa) ở `Tests/Project.SoQuy.Application.Tests/Helpers/AesGcmTextTests.cs`
- [X] T017 [P] Test model EF không mở kết nối DB (UNIQUE, index `(Status, NextAttemptAt)`, `CASCADE`, không FK tới tài khoản) ở `Tests/Project.SoQuy.Application.Tests/Infrastructure/MySql/AccountDeletionModelTests.cs`
- [X] T018 Tạo repository và đăng ký ở `AddBaseMySqlFactory` (cả hai API đều dùng): `Core/Project.SoQuy.Domain/Repositories/AccountDeletions/IAccountDeletionRequestRepository.cs` (`GetPendingAsync`, `HasPendingAsync`), `IAccountDeletionVerificationRepository.cs` (`DeleteByRequestAsync`); cài đặt ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/AccountDeletions/`; sửa `Infrastructure/Project.SoQuy.Infrastructure.MySql/MySqlFactory.cs`
- [X] T019 Tạo migration `AddAccountDeletion` ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Migrations/`, đọc lại Up / Down theo mục "Migration" của data-model.md; provider không sinh đúng cột sinh thì viết bằng `migrationBuilder.Sql`. KHÔNG áp dụng
- [ ] T020 **HỎI**: áp migration lên DB **phát triển** bằng cách chạy `Presentation/SoQuy.Controller.Auth`, rồi kiểm `SHOW CREATE TABLE` của ba bảng và thử UNIQUE của `PendingUserId` (một tài khoản có nhiều yêu cầu đã hủy, chỉ một yêu cầu đang chờ)
- [X] T021 Tách `DeleteUserAndDataAsync` mà 001 để lại thành các bước gọi riêng ở `Core/Project.SoQuy.Domain/Repositories/Auths/IAccountDeletionRepository.cs` và `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Auths/AccountDeletionRepository.cs`: `LockOwnedFundsAsync` (001 đã có, giữ nguyên), `LockUsersAsync` (mới); cả hai `FOR UPDATE`, theo `Id`, `FromSql` không ghép LINQ; mọi câu đọc và ghi trên bảng quỹ kèm `IgnoreQueryFilters()` như 001 T013, vì query filter làm EF bọc câu khóa vào truy vấn con và bỏ sót quỹ đã xóa mềm; `DetachMembersAsync(userId, now)`, `DeleteOwnedFundsAsync` (gồm quỹ đã xóa mềm, trả mã quỹ), `DeleteUserAsync`. Quy tắc tên và gỡ tài khoản theo `FundMemberEntity.DisplayName`, `FundMemberEntity.UserId`, `FundMemberEntity.AccountDeletedAt` ở [001/data-model.md](../001-tao-sua-quy/data-model.md). `Core/Project.SoQuy.Application/Services/Business/UserService.cs` gọi lại đúng thứ tự cũ, gồm 409 / 3138; API cũ chưa đổi hành vi
- [X] T022 Sửa mock theo các hàm mới ở `Tests/Project.SoQuy.Application.Tests/Services/Business/UserServiceDeleteAccountTests.cs`, giữ nguyên mọi điều kiện đang kiểm

**Checkpoint**: build và test pass; API cũ chạy như trước.

---

## Phase 3: User Story 4 - Đổi ý trong thời gian chờ (Priority: P2, làm trước)

**Goal**: tài khoản đang chờ xóa không có phiên nào; đăng nhập lại chỉ thấy ngày xóa và chọn giữ thì mới hủy.

**Independent Test**: với một yêu cầu `Pending` có sẵn, `login/*` trả `pendingDeletion` không token và không đổi ngày; `cancel-deletion/*` trả token, quỹ không đổi. Trước khi có US1, kiểm bằng test với mock; kịch bản 10, 11 của quickstart chạy sau Phase 4.

**Vì sao làm trước**: không ai được gửi yêu cầu khi chưa có cách hủy (bước 3 của plan.md).

- [ ] T023 [P] [US4] Tạo `Core/Project.SoQuy.Application.Contract/DTOs/AccountDeletions/PendingDeletionDto.cs`, thêm `PendingDeletion` vào `Core/Project.SoQuy.Application.Contract/DTOs/Auths/AuthResponseDto.cs`, map ở `Core/Project.SoQuy.Application/SoQuyAutoMapper.cs`; thời gian trả ra là UTC có `Z`
- [ ] T024 [P] [US4] Tách kiểm khóa do vi phạm (401 / 1024) thành hàm gọi riêng được ở `Core/Project.SoQuy.Domain/Managers/Auths/IAuthManager.cs` và `AuthManager.cs`; `GenerateJwtToken` vẫn kiểm
- [ ] T025 [P] [US4] Thêm `TryCancelAsync` ở `Core/Project.SoQuy.Domain/Repositories/AccountDeletions/IAccountDeletionRequestRepository.cs` và `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/AccountDeletions/AccountDeletionRequestRepository.cs`: một `UPDATE` có điều kiện `Status = Pending`, đặt data-model.md `AccountDeletionRequestEntity.CancelledAt` và data-model.md `AccountDeletionRequestEntity.NextAttemptAt` = `null`, trả có đổi được hay không
- [ ] T026 [P] [US4] Coi tài khoản có yêu cầu `Pending` là không còn phiên (`Revoked`), gộp vào truy vấn đang chạy ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Auths/AccountStatusChecker.cs`; tách phần quyết định thành hàm thuần `internal static`; sửa doc ở `Core/Project.SoQuy.Domain.Share/Models/Auths/IAccountStatusChecker.cs`
- [ ] T027 [US4] Sửa `Core/Project.SoQuy.Application/Services/Auths/AuthService.cs` và `Core/Project.SoQuy.Application.Contract/Services/Auths/IAuthService.cs`: `login/*`, `register/*` kiểm khóa rồi trả `pendingDeletion`; `refresh-token` trả 401 / 1012 khi đang chờ xóa
- [ ] T028 [US4] Thêm `CancelDeletionGoogleAsync`, `CancelDeletionAppleAsync` ở `Core/Project.SoQuy.Application.Contract/Services/Auths/IAuthService.cs`, `Core/Project.SoQuy.Application/Services/Auths/AuthService.cs`: trong một transaction hủy yêu cầu, xóa các `AccountDeletionVerifications` của nó, cấp phiên mới. Không hủy được thì đọc lại tài khoản từ DB: còn → đăng nhập bình thường; đã bị xóa hẳn → `requiresRegistration`. Không hoàn lại quyền chủ quỹ đã chuyển
- [ ] T029 [US4] Thêm `cancel-deletion/google`, `cancel-deletion/apple` (`[AllowAnonymous]` từng action) và sửa bảng mã lỗi của `login/*`, `register/*`, `refresh-token` ở `Presentation/SoQuy.Controller.Auth/Controllers/AuthController.cs` theo contracts/auth-api-changes.md
- [ ] T030 [P] [US4] Test đăng nhập, đăng ký, làm mới, hủy (đang chờ, bấm hai lần, vừa bị xóa hẳn, bị khóa, token sai, lỗi giữa chừng → rollback) ở `Tests/Project.SoQuy.Application.Tests/Services/Auths/AuthServiceTests.cs`
- [ ] T031 [P] [US4] Test hàm thuần của T026 ở `Tests/Project.SoQuy.Application.Tests/Infrastructure/MySql/AccountStatusCheckerTests.cs` và kiểm khóa ở `Tests/Project.SoQuy.Application.Tests/Managers/Auths/AuthManagerTests.cs`; chạy lại `Tests/Project.SoQuy.Application.Tests/Validation/SessionCheckTests.cs`, chỉ sửa nếu hợp đồng đổi
- [ ] T032 [P] [US4] Thêm hai action mới vào danh sách ở `Tests/Project.SoQuy.Application.Tests/Validation/AnonymousEndpointTests.cs`

**Checkpoint**: hủy được yêu cầu; chưa có cách nào tạo yêu cầu.

---

## Phase 4: User Story 1 - Xóa tài khoản của mình (Priority: P1)

**Goal**: người không là chủ quỹ nào tự gửi yêu cầu trong app; đến ngày thì tài khoản bị xóa hẳn và nhận email.

**Independent Test**: thành viên thường gửi yêu cầu → 200, ngày xóa +14 ngày, mọi máy nhận 401; sau khi tác vụ nền chạy, hồ sơ và cách đăng nhập không còn, tên trong quỹ và số dư không đổi.

### Gửi yêu cầu

- [ ] T033 [P] [US1] Tạo `Core/Project.SoQuy.Domain/Managers/AccountDeletions/IAccountDeletionManager.cs`, `AccountDeletionManager.cs`, đăng ký ở `Core/Project.SoQuy.Domain/DomainFactory.cs`: sinh `verificationToken` 256 bit và băm theo data-model.md `AccountDeletionVerificationEntity.TokenHash`; kiểm lần xác nhận theo data-model.md `AccountDeletionVerificationEntity.ExpiresAt`, data-model.md `AccountDeletionVerificationEntity.Source` và tài khoản → 422 / 3140; lần xác nhận đã gắn với yêu cầu đang `Pending` vẫn hợp lệ dù quá hạn, để gửi lại không tạo yêu cầu thứ hai; tính data-model.md `AccountDeletionRequestEntity.ScheduledDeletionAt` và lịch thử lại theo R5. Dùng `Clock`
- [ ] T034 [P] [US1] Thêm `RevokeByUserIdAsync` ở `Core/Project.SoQuy.Domain/Repositories/Auths/IRefreshTokenRepository.cs`, `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Auths/RefreshTokenRepository.cs`; đăng ký repository này cho Business ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/MySqlFactory.cs`
- [ ] T035 [US1] Tạo DTO ở `Core/Project.SoQuy.Application.Contract/DTOs/AccountDeletions/` theo contracts/account-deletion-api.md, mỗi DTO một file, attribute có mã 107–111: `AccountDeletionPreviewDto`, `OwnedFundDeletionDto`, `NewOwnerCandidateDto`, `OutstandingContributionDto`, `VerifyIdentityDto`, `VerifyIdentityResultDto`, `SubmitAccountDeletionDto`, `FundTransferDecisionDto`, `AccountDeletionResultDto`; map ở `Core/Project.SoQuy.Application/SoQuyAutoMapper.cs`
- [ ] T036 [US1] Thêm truy vấn hồ sơ cho preview (tên, email, nhà cung cấp đã nối, yêu cầu đang chờ) trong **một** lượt, không theo dõi thay đổi: model `Core/Project.SoQuy.Domain/Models/AccountDeletions/AccountDeletionProfile.cs`, hàm `GetProfileAsync` ở `Core/Project.SoQuy.Domain/Repositories/Auths/IAccountDeletionRepository.cs`, `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Auths/AccountDeletionRepository.cs`; thêm `GetByTokenHashesAsync` ở `Core/Project.SoQuy.Domain/Repositories/AccountDeletions/IAccountDeletionVerificationRepository.cs` và lớp cài đặt
- [ ] T037 [US1] Viết `GetPreviewAsync`, `VerifyAsync` ở `Core/Project.SoQuy.Application.Contract/Services/AccountDeletions/IAccountDeletionService.cs`, `Core/Project.SoQuy.Application/Services/AccountDeletions/AccountDeletionService.cs`, đăng ký ở `Core/Project.SoQuy.Application/ServiceFactory.cs`: chọn `client_id`, `redirect_uri` theo `platform`; chỉ khớp `(provider, sub)`, không nối theo email; mọi lý do không khớp → cùng 422 / 3139; lưu data-model.md `AccountDeletionVerificationEntity.ClientId` và data-model.md `AccountDeletionVerificationEntity.ProviderToken` (mã hóa). `ownedFunds` tạm rỗng tới US2, `outstandingContributions` rỗng tới THU-02
- [ ] T038 [US1] Viết `SubmitAsync` ở `Core/Project.SoQuy.Application/Services/AccountDeletions/AccountDeletionService.cs` theo "Transaction ghi nhận yêu cầu" của data-model.md, mức `ReadCommitted`, không gọi mạng trong transaction; đặt data-model.md `AccountDeletionRequestEntity.NextAttemptAt`, gán data-model.md `AccountDeletionVerificationEntity.RequestId`, thu hồi mọi phiên; trả `willEmail`, `manualRevocationProviders`. Tới khi có US2: còn là chủ quỹ nào chưa xóa, hoặc có gửi quyết định quỹ → 409 / 3141
- [ ] T039 [US1] Tạo `Presentation/SoQuy.Controller.Business/Controllers/AccountDeletionController.cs` với ba endpoint cho người đã đăng nhập, bảng mã lỗi trong `<remarks>`
- [ ] T040 [P] [US1] Thêm `reauth/apple/callback` theo contracts/auth-api-changes.md ở `Presentation/SoQuy.Controller.Auth/Controllers/AuthController.cs`, `Core/Project.SoQuy.Application/Services/Auths/AuthService.cs`, `Core/Project.SoQuy.Application.Contract/Services/Auths/IAuthService.cs`, DTO riêng `Core/Project.SoQuy.Application.Contract/DTOs/Auths/AppleReauthCallbackDto.cs` (không attribute, service tự giới hạn độ dài); `login/apple/callback` vẫn không chuyển tiếp `code`; không ghi `code` vào log
- [ ] T041 [P] [US1] Test manager (token, băm, hết hạn, sai nơi, sai tài khoản, gửi lại, lịch 1 phút – 6 giờ) ở `Tests/Project.SoQuy.Application.Tests/Managers/AccountDeletions/AccountDeletionManagerTests.cs`
- [ ] T042 [P] [US1] Test preview, xác nhận danh tính, xác nhận cuối (từng nhánh 3139, 3140, 3141, 503; đã có yêu cầu → cùng ngày; lỗi giữa chừng → rollback; trước xác nhận cuối không đổi gì) ở `Tests/Project.SoQuy.Application.Tests/Services/AccountDeletions/AccountDeletionServiceTests.cs`
- [ ] T043 [P] [US1] Test giới hạn DTO ở `Tests/Project.SoQuy.Application.Tests/Validation/DtoValidationTests.cs`; callback ở `Tests/Project.SoQuy.Application.Tests/Services/Auths/AuthServiceTests.cs`; thêm callback vào `Tests/Project.SoQuy.Application.Tests/Validation/AnonymousEndpointTests.cs`

### Xóa hẳn

- [ ] T044 [P] [US1] Thêm khung thông báo không có ô mã, không nhận họ tên ở `Lib/Project.SoQuy.Libs/Emails/EmailLayout.cs`; nội dung email ghi nhận và email xóa xong theo R8 ở `Lib/Project.SoQuy.Libs/Emails/AccountDeletionEmails.cs` (ngày theo giờ Việt Nam); test ở `Tests/Project.SoQuy.Application.Tests/Emails/EmailLayoutTests.cs`
- [ ] T045 [US1] Thêm vào `Core/Project.SoQuy.Domain/Repositories/AccountDeletions/IAccountDeletionRequestRepository.cs`, `IAccountDeletionVerificationRepository.cs` và lớp cài đặt ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/AccountDeletions/`: lấy tối đa 20 yêu cầu tới giờ, nhận việc 10 phút theo data-model.md `AccountDeletionRequestEntity.LeaseUntil`, `Pending → DataDeleted` bằng `UPDATE` có điều kiện, ghi mốc từng việc, lùi lịch theo data-model.md `AccountDeletionRequestEntity.AttemptCount`, xóa lần xác nhận hết hạn chưa dùng
- [ ] T046 [US1] Viết giai đoạn 1 ở `Core/Project.SoQuy.Application.Contract/Services/AccountDeletions/IAccountDeletionJobService.cs`, `Core/Project.SoQuy.Application/Services/AccountDeletions/AccountDeletionJobService.cs`, đăng ký ở `Core/Project.SoQuy.Application/ServiceFactory.cs`: email ghi nhận (data-model.md `AccountDeletionRequestEntity.RequestEmailSentAt`; lỗi không cản ngày xóa) và "Transaction xóa hẳn" của data-model.md bằng các hàm của T021; ghi data-model.md `AccountDeletionRequestEntity.CleanupPayload` (mã hóa) qua model `Core/Project.SoQuy.Domain/Models/AccountDeletions/DeletionCleanupPayload.cs`. 0 dòng đổi → dừng, người dùng đã hủy
- [ ] T047 [US1] Viết giai đoạn 2 ở `Core/Project.SoQuy.Application/Services/AccountDeletions/AccountDeletionJobService.cs`: email xóa xong (data-model.md `AccountDeletionRequestEntity.CompletionEmailSentAt`) → ngắt quyền từng nhà cung cấp, chờ email tối đa 24 giờ → `IFileStorage.DeleteOwnerAsync` cho tài khoản và các quỹ đã xóa. Việc xong thì ghi ngay; hết việc → `Completed`, `CleanupPayload` = `null`, xóa các lần xác nhận. Tới ngày 20 → dừng, `Completed` kèm data-model.md `AccountDeletionRequestEntity.FailedSteps` và `LogError`; quá ngày hẹn 24 giờ mà còn `Pending` → `LogError`
- [ ] T048 [US1] Tạo `Presentation/SoQuy.Controller.Business/Workers/AccountDeletionWorker.cs` và đăng ký ở `Presentation/SoQuy.Controller.Business/Program.cs`: mỗi phút, scope DI riêng cho từng yêu cầu, một yêu cầu lỗi không dừng yêu cầu khác, tắt máy chủ thì dừng gọn; log theo bảng "Theo dõi" của contracts/deletion-integration.md
- [ ] T049 [P] [US1] Test tác vụ nền (thứ tự việc, email lỗi, đã hủy, chạy tiếp từ `DataDeleted`, không có email, không có token, ngày 20, quá 24 giờ) ở `Tests/Project.SoQuy.Application.Tests/Services/AccountDeletions/AccountDeletionJobServiceTests.cs`; worker ở `Tests/Project.SoQuy.Application.Tests/Workers/AccountDeletionWorkerTests.cs`

**Checkpoint**: luồng đầy đủ cho người không là chủ quỹ. API cũ vẫn còn, chủ quỹ chưa đi được luồng mới: **chưa phát hành**.

---

## Phase 5: User Story 2 - Chủ quỹ xóa tài khoản (Priority: P1)

**Goal**: chủ quỹ chọn chủ mới cho từng quỹ và đồng ý riêng với từng quỹ bị xóa theo.

**Independent Test**: chủ của một quỹ nhiều người và một quỹ chỉ có mình: thiếu quyết định → 409 / 3141, không đổi gì; đủ → quỹ thứ nhất đổi chủ ngay, có nhật ký và thông báo; quỹ thứ hai còn nguyên tới ngày xóa hẳn.

- [ ] T050 [P] [US2] Thêm `OwnerTransferred = 4` ở `Core/Project.SoQuy.Domain.Share/Enums/Funds/FundAuditAction.cs`; thêm chuyển chủ quỹ kèm nhật ký và `FundOwnerTransferEntity` ở `Core/Project.SoQuy.Domain/Managers/Funds/IFundManager.cs`, `FundManager.cs`, tạo `Core/Project.SoQuy.Domain/Repositories/Funds/IFundOwnerTransferRepository.cs`, `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Funds/FundOwnerTransferRepository.cs` và đăng ký ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/MySqlFactory.cs`; theo data-model.md `FundOwnerTransferEntity.FromMemberId`, data-model.md `FundOwnerTransferEntity.ToMemberId` và `FundAuditLogEntity.Changes` ở [001/data-model.md](../001-tao-sua-quy/data-model.md). Người nhận phải là thành viên có tài khoản của chính quỹ đó
- [ ] T051 [P] [US2] Đọc quỹ đang làm chủ kèm người nhận được trong tối đa hai truy vấn, không phụ thuộc số quỹ, loại người đang chờ xóa: model `OwnedFundInfo.cs`, `FundCandidateInfo.cs` ở `Core/Project.SoQuy.Domain/Models/AccountDeletions/`, hàm `GetOwnedFundsAsync` ở `Core/Project.SoQuy.Domain/Repositories/Auths/IAccountDeletionRepository.cs`, `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Auths/AccountDeletionRepository.cs`
- [ ] T052 [US2] Thêm xếp loại quỹ, đối chiếu quyết định (thiếu, thừa, trùng, người không nhận được → 409 / 3141) và chọn người vào quỹ sớm nhất (`CreatedAt`, rồi `Id`) theo mục "Xếp loại quỹ" của data-model.md ở `Core/Project.SoQuy.Domain/Managers/AccountDeletions/IAccountDeletionManager.cs`, `AccountDeletionManager.cs`
- [ ] T053 [US2] Nối vào `Core/Project.SoQuy.Application/Services/AccountDeletions/AccountDeletionService.cs`, bỏ chặn tạm của T038: preview có `ownedFunds`, `balance`; xác nhận cuối khóa quỹ rồi tài khoản, đọc lại và xếp loại dưới khóa, chuyển quyền ngay, quỹ bị xóa theo còn nguyên. Cả preview tối đa ba truy vấn
- [ ] T054 [US2] Xếp loại lại trong transaction xóa hẳn ở `Core/Project.SoQuy.Application/Services/AccountDeletions/AccountDeletionJobService.cs`: quỹ lại có người nhận được → tự chuyển kèm nhật ký và thông báo, còn lại xóa cứng; `ownerId` của quỹ đã xóa nằm trong `CleanupPayload`
- [ ] T055 [US2] Thông báo cho chủ quỹ mới theo contracts/account-deletion-api.md: `Core/Project.SoQuy.Application.Contract/DTOs/Funds/FundOwnerTransferDto.cs`, `Core/Project.SoQuy.Application.Contract/Services/Funds/IFundOwnerTransferService.cs`, `Core/Project.SoQuy.Application/Services/Funds/FundOwnerTransferService.cs`, `Core/Project.SoQuy.Application/ServiceFactory.cs`, `Core/Project.SoQuy.Application/SoQuyAutoMapper.cs`, `Presentation/SoQuy.Controller.Business/Controllers/FundOwnerTransfersController.cs`; đánh dấu data-model.md `FundOwnerTransferEntity.SeenAt`, gọi lại vẫn 204, của người khác → 404 / 3132
- [ ] T056 [P] [US2] Test chuyển chủ quỹ ở `Tests/Project.SoQuy.Application.Tests/Managers/Funds/FundManagerTests.cs`; xếp loại và quyết định ở `Tests/Project.SoQuy.Application.Tests/Managers/AccountDeletions/AccountDeletionManagerTests.cs`; kịch bản 5–8 ở `Tests/Project.SoQuy.Application.Tests/Services/AccountDeletions/AccountDeletionServiceTests.cs`; kịch bản 20 ở `AccountDeletionJobServiceTests.cs` cùng thư mục; thông báo ở `Tests/Project.SoQuy.Application.Tests/Services/Funds/FundOwnerTransferServiceTests.cs`

**Checkpoint**: luồng mới đủ cho cả chủ quỹ và thành viên trong app.

---

## Phase 6: User Story 3 - Cả nhóm vẫn có sổ đầy đủ (Priority: P1)

**Goal**: sau khi xóa hẳn chỉ còn tên trong quỹ; số dư, nhật ký và thành viên không đổi.

**Independent Test**: ghi lại quỹ trước và so sau khi xóa hẳn: chỉ dòng thành viên của người xóa đổi `UserId`, `AccountDeletedAt` (và `DisplayName` theo tên hồ sơ lần cuối); tìm email, `sub`, `UserId` trong mọi bảng không thấy.

- [ ] T057 [US3] Khi `Completed`, đưa data-model.md `AccountDeletionRequestEntity.UserId` về `null` ở **mọi** yêu cầu của tài khoản, gồm yêu cầu đã hủy, và xóa mọi `AccountDeletionVerifications` của tài khoản: hàm `ClearIdentityAsync` ở `Core/Project.SoQuy.Domain/Repositories/AccountDeletions/IAccountDeletionRequestRepository.cs`, `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/AccountDeletions/AccountDeletionRequestRepository.cs`, gọi ở `Core/Project.SoQuy.Application/Services/AccountDeletions/AccountDeletionJobService.cs`
- [ ] T058 [P] [US3] Test quét model EF để tính năng sau không làm hỏng việc xóa: mọi FK tới `Funds`, `FundMembers` là `CASCADE`; bảng thuộc quỹ không trỏ tới `AspNetUsers`, trừ `Funds.OwnerUserId` và `FundMembers.UserId` (RESTRICT), ở `Tests/Project.SoQuy.Application.Tests/Infrastructure/MySql/FundDeletionModelTests.cs`
- [ ] T059 [P] [US3] Test hoàn tất gỡ sạch danh tính, và log của luồng xóa không chứa `UserId`, email, mã, token hoặc đường dẫn tệp, ở `Tests/Project.SoQuy.Application.Tests/Services/AccountDeletions/AccountDeletionPrivacyTests.cs`
- [ ] T060 [US3] **HỎI** (thêm thành viên bằng SQL và lùi ngày trên DB **phát triển**): chạy kịch bản 12 và 13 của `specs/003-xoa-tai-khoan/quickstart.md` trên MySQL thật. Chưa có `ClientSecret` thì thêm dòng yêu cầu bằng SQL; phần ngắt quyền để lại T075

**Checkpoint**: dữ liệu còn lại đúng bảng "Dữ liệu sau khi xóa" của spec.

---

## Phase 7: Bỏ API xóa ngay (chung cho US1–US4)

**Mục đích**: bước 6 của plan.md. Chỉ làm khi Phase 3–6 đã xong; trước đó bỏ đi thì có người không còn cách xóa tài khoản. Phát hành cùng bản app mới, vì app cũ đang gọi hai endpoint này.

- [ ] T061 Xóa `DELETE /api/User`, `GET /api/User/apple-status` ở `Presentation/SoQuy.Controller.Business/Controllers/UserController.cs`; xóa `DeleteAccountAsync`, `IsAppleLinkedAsync` và phần chỉ chúng dùng, gồm bước tạm 409 / 3138 của 001, ở `Core/Project.SoQuy.Application/Services/Business/UserService.cs`, `Core/Project.SoQuy.Application.Contract/Services/Business/IUserService.cs`
- [ ] T062 Xóa phần không còn nơi dùng: `RevokeAsync` cũ ở `Core/Project.SoQuy.Domain/Integrations/Apple/IAppleService.cs`, `Infrastructure/Integrations/Project.SoQuy.Integration.Apple/Services/AppleService.cs`; `GetAppleSubjectAsync` ở `Core/Project.SoQuy.Domain/Managers/Auths/IUserSoQuyManager.cs`, `UserSoQuyManager.cs`; `GetStoredFileNamesAsync` và `HasOwnedFundWithOtherAccountsAsync` (bước tạm của 001) ở `Core/Project.SoQuy.Domain/Repositories/Auths/IAccountDeletionRepository.cs`, `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Auths/AccountDeletionRepository.cs`; `AppleAuthorizationCodeMaxLength` ở `Core/Project.SoQuy.Domain.Share/Constants/Auths/UserFieldConstants.cs`
- [ ] T063 Bỏ 3138 ở `Lib/Project.SoQuy.Libs/Constants/ErrorCode/ErrorCodeBusiness.cs`, `Lib/Project.SoQuy.Libs/Constants/ErrorMessage/ErrorMessageBusiness.cs`, để lại comment không cấp lại số này
- [ ] T064 Xóa `Tests/Project.SoQuy.Application.Tests/Services/Business/UserServiceDeleteAccountTests.cs` và các test `RevokeAsync` cũ ở `Tests/Project.SoQuy.Application.Tests/Integrations/AppleServiceTests.cs` sau khi đối chiếu từng ca đã có ở test mới; thêm test hai endpoint cũ không còn (kịch bản 23) ở `Tests/Project.SoQuy.Application.Tests/Validation/RemovedEndpointTests.cs`

**Checkpoint**: chỉ còn một đường xóa tài khoản, luôn có xác nhận danh tính và 14 ngày chờ.

---

## Phase 8: User Story 5 - Gửi yêu cầu xóa khi không còn ứng dụng (Priority: P2)

**Goal**: trang web công khai đi cùng luồng, cùng service với app.

**Independent Test**: trên máy không có app, mở `/account-deletion`, xóa một tài khoản có quỹ; tài khoản chưa từng dùng Sổ Quỹ → đúng thông báo của mã sai.

- [ ] T065 [US5] Thêm `VerifyWebAsync`, `GetWebPreviewAsync`, `SubmitWebAsync` ở `Core/Project.SoQuy.Application.Contract/Services/AccountDeletions/IAccountDeletionService.cs`, `Core/Project.SoQuy.Application/Services/AccountDeletions/AccountDeletionService.cs`, dùng chung phần xử lý với app: tài khoản lấy từ lần xác nhận có data-model.md `AccountDeletionVerificationEntity.Source` = `Web`, không nhận mã người dùng; luôn dùng cấu hình web; đã có yêu cầu đang chờ → preview trả `pendingDeletion`, gửi lại trả cùng ngày. DTO `WebVerifyIdentityDto.cs`, `WebAccountDeletionPreviewRequestDto.cs` ở `Core/Project.SoQuy.Application.Contract/DTOs/AccountDeletions/`
- [ ] T066 [P] [US5] Viết `Core/Project.SoQuy.Application/AccountDeletionPage/app.js` theo contracts/web-page.md: Google Identity Services và Sign in with Apple JS dạng popup, đủ các bước trên trang, `verificationToken` chỉ trong bộ nhớ, dữ liệu chèn bằng `textContent`, chữ hiển thị lấy từ HTML để dùng chung hai ngôn ngữ
- [ ] T067 [P] [US5] **CHẶN phần tên nhà phát triển** (phải đúng như trên Google Play; chưa có thì để `TODO` thấy rõ, không phát hành): viết `Core/Project.SoQuy.Application/AccountDeletionPage/account-deletion.vi.html`, `account-deletion.en.html` theo contracts/web-page.md và bảng "Dữ liệu sau khi xóa" của spec: đọc được trước khi đăng nhập, nói rõ tên được giữ và chủ mới giữ tiền, dùng được bằng bàn phím và trình đọc màn hình, xem được trên điện thoại
- [ ] T068 [US5] Nhúng ba tệp ở `Core/Project.SoQuy.Application/Project.SoQuy.Application.csproj` (`WithCulture=false` như văn bản pháp lý); viết `Core/Project.SoQuy.Application.Contract/Services/AccountDeletions/IAccountDeletionPageService.cs`, `Core/Project.SoQuy.Application/Services/AccountDeletions/AccountDeletionPageService.cs`, đăng ký ở `Core/Project.SoQuy.Application/ServiceFactory.cs`: chọn ngôn ngữ, chèn client ID công khai và địa chỉ trả về, không chèn khóa bí mật
- [ ] T069 [US5] Tạo `Presentation/SoQuy.Controller.Business/Controllers/AccountDeletionWebController.cs`: ba endpoint `AccountDeletionWeb`, hai endpoint trang `/account-deletion` và `/account-deletion/app.js`, `[AllowAnonymous]` từng action, đủ header bảo mật của contracts/web-page.md
- [ ] T070 [P] [US5] Test nhánh web (token của app không dùng được, mã sai và tài khoản lạ cho cùng kết quả, gửi lại, đang chờ) ở `Tests/Project.SoQuy.Application.Tests/Services/AccountDeletions/AccountDeletionServiceWebTests.cs`; trang và header ở `Tests/Project.SoQuy.Application.Tests/Services/AccountDeletions/AccountDeletionPageServiceTests.cs`, `Tests/Project.SoQuy.Application.Tests/Controllers/AccountDeletionWebControllerTests.cs`; thêm năm action vào `Tests/Project.SoQuy.Application.Tests/Validation/AnonymousEndpointTests.cs`
- [ ] T071 [US5] **HỎI, CHẶN** (cần tên miền HTTPS đã khai báo ở Google và Services ID của Apple, `ClientSecret` của Google, khóa riêng của Apple, tài khoản thật): chạy kịch bản 21, 22 của `specs/003-xoa-tai-khoan/quickstart.md` trên điện thoại và máy tính

**Checkpoint**: có đường dẫn để điền vào Google Play Console; không đổi đường dẫn sau khi phát hành.

---

## Phase 9: Polish

- [ ] T072 [P] Cập nhật `CLAUDE.md` của backend: cấu hình mới, endpoint mới và đã bỏ, tác vụ nền, nghĩa vụ xóa dữ liệu của tính năng mới, hai API phải cùng bản, `Config-prod/` cần `AccountDeletion.json`; việc vận hành: sao lưu khóa mã hóa, không đổi khóa khi còn yêu cầu dở, cảnh báo cho `LogError`, câu SQL kiểm SC-003, hộp thư tự xóa thư đã gửi
- [ ] T073 **CHẶN** (cần người có chuyên môn pháp lý duyệt việc giữ tên, hạn 20 ngày, thời gian giữ bản sao lưu và log, cùng tên miền của trang): viết lại `Core/Project.SoQuy.Application/Legal/Documents/privacy.vi.html`, `privacy.en.html` theo bản đã duyệt, đổi `LegalConstants.CurrentVersion` ở `Core/Project.SoQuy.Domain.Share/Constants/Base/LegalConstants.cs` **cùng lúc** với `LEGAL_VERSION` của app; sửa `Tests/Project.SoQuy.Application.Tests/Services/Base/LegalDocumentServiceTests.cs` nếu cần
- [ ] T074 **HỎI** (sửa dữ liệu DB **phát triển**, chạy hai bản Business API): chạy tay trên MySQL các kịch bản 9, 16–20 của `specs/003-xoa-tai-khoan/quickstart.md`, rồi câu SQL kiểm SC-003. Chưa có `ClientSecret` thì thêm lần xác nhận bằng SQL (băm của token tự chọn)
- [ ] T075 **HỎI, CHẶN** (cần `ClientSecret` của Google, khóa riêng và Services ID của Apple, tên miền cho Apple trên Android, tài khoản thật, bản app mới): chạy kịch bản 1–4, 10, 11, 14, 15 của `specs/003-xoa-tai-khoan/quickstart.md`
- [ ] T076 Chạy `dotnet build`, `dotnet test` trên `SoQuyBackend.slnx`; kiểm `Config/AccountDeletion.json`, `Config/Google.json`, `Config/Apple.json` không có bí mật production

---

## Dependencies

```text
001 xong ─► Phase 1 ─► Phase 2 ─► US4 ─► US1 ─► US2 ─► US3 ─► Phase 7 (bỏ API cũ) ─► phát hành cùng app
                                                  └────────► US5 ─────────────────► Phase 9
```

- **Khác thứ tự ưu tiên của spec**: US4 (P2) làm trước US1–US3 (P1), để không ai gửi yêu cầu rồi kẹt không hủy được.
- **US1** cần US4. **US2** mở rộng preview, xác nhận cuối và xóa hẳn của US1. **US3** cần US1; T060 cần cả US2 để kiểm quỹ nhiều người.
- **US5** dùng service của US1 và US2, không cần US3 hoặc Phase 7. Google Play đòi có trang này, nên vẫn phải xong trước khi nộp lên cửa hàng.
- **Phase 7** cần US4, US1, US2, US3 đều xong. Không kéo lên sớm.
- **T040** (callback Apple cho Android) nằm ở US1, sớm hơn bước 7 của plan.md: nếu để sau Phase 7, người chỉ có Apple trên Android sẽ không còn cách xóa tài khoản.
- **T012** không chặn việc viết mã, nhưng kết quả xấu trên iOS có thể đổi R3; nên có trước T037.
- Migration là một tệp duy nhất, nên cả ba entity nằm ở Phase 2 dù `FundOwnerTransferEntity` chỉ dùng từ US2.

### Chờ người dùng

| Thứ cần có | Task bị chặn |
|---|---|
| `ClientSecret` của Google | T012, T071, T075 |
| Khóa riêng, `TeamId`, `KeyId`, Services ID của Apple | T071, T075 |
| Tên miền HTTPS | T071, T073, T075 (Apple trên Android) |
| Tên nhà phát triển trên Google Play | T067 |
| Duyệt pháp lý | T073 |
| Đồng ý chạy trên DB phát triển hoặc tài khoản thật | T012, T020, T060, T071, T074, T075 |

## Parallel

- **Phase 1**: T002, T003, T004.
- **Phase 2**: sau T007 làm T008 cùng T009, rồi T010 cùng T011. Nhánh dữ liệu (T013, T014) chạy song song với nhánh đổi mã; T016 cùng T017 sau T015.
- **US4**: T023, T024, T025, T026 cùng lúc; T030, T031, T032 sau T029.
- **US1**: T033 cùng T034; T040 và T044 tách riêng khỏi chuỗi T035–T039; T041, T042, T043 sau T040.
- **US2**: T050 cùng T051.
- **US3**: T058, T059 sau T057.
- **US5**: T066 cùng T067, song song với T065.
- **Hai người**: sau US2, một người làm US3 và Phase 7, một người làm US5.

Ví dụ với US4:

```text
T023  PendingDeletionDto, AuthResponseDto, SoQuyAutoMapper
T024  AuthManager: kiểm khóa gọi riêng được
T025  AccountDeletionRequestRepository.TryCancelAsync
T026  AccountStatusChecker: đang chờ xóa = hết phiên
```

## Implementation Strategy

1. **MVP để chạy thử nội bộ**: Phase 1, 2, US4, US1. Thành viên thường xóa, hủy được; chủ quỹ bị từ chối an toàn. API cũ còn nguyên.
2. **Mốc phát hành trong app**: thêm US2, US3, Phase 7, cùng bản app mới.
3. **Mốc nộp cửa hàng**: thêm US5, Phase 9 và mọi mục ở bảng "Chờ người dùng".

Dừng ở mỗi checkpoint để build, test và xem lại. Chưa kiểm được trong 003: link mời (chờ TV-01), ghi chú "Đã xóa tài khoản" trong danh sách thành viên (chờ API thành viên của TV-01), số dư khi có giao dịch thật và tiền đóng còn thiếu (chờ CHI-01, THU-02).
