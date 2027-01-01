# Tasks: Q-01 Tạo và sửa quỹ

**Input**: `specs/001-tao-sua-quy/` (plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md)

**Tests**: có, vì `.claude/rules/testing.md` bắt buộc test cho luồng thành công và từng nhánh `throw` của Service / Manager. Test đặt
sau phần code của cùng story, như 002, để mỗi bước đều build được.

Đường dẫn tính từ `backend/SoQuyBackend/`. `[P]` = làm song song được: khác file và không chờ task nào chưa xong trong cùng nhóm.
Quy tắc của từng trường nằm ở [data-model.md](./data-model.md); task chỉ dẫn tên trường, không chép lại.

**Phạm vi**: chỉ backend. Việc phía app: mục [Việc phía app](./contracts/funds-api.md#việc-phía-app) ở cuối hợp đồng API, không có task ở đây.

**Thứ tự bắt buộc** (plan.md, "Thứ tự làm"): `DELETE /api/User` (T013 – T015) phải xong ngay sau khi có bảng và **trước** mọi cách tạo quỹ (T018 trở đi).

## Phase 1: Setup

- [X] T001 Chạy `dotnet build` và `dotnet test` trên `SoQuyBackend.slnx` để chắc nền đang xanh trước khi sửa
- [X] T002 [P] Thêm mã 3132 – 3138 theo bảng "Mã lỗi" của `contracts/funds-api.md` ở `Lib/Project.SoQuy.Libs/Constants/ErrorCode/ErrorCodeBusiness.cs` và thông điệp tiếng Việt ở `Lib/Project.SoQuy.Libs/Constants/ErrorMessage/ErrorMessageBusiness.cs`
- [X] T003 [P] Thêm `FundType` và `FundAuditAction` (giá trị 1 – 3) ở `Core/Project.SoQuy.Domain.Share/Enums/Funds/FundType.cs`, `Core/Project.SoQuy.Domain.Share/Enums/Funds/FundAuditAction.cs`; `FundFieldConstants` ở `Core/Project.SoQuy.Domain.Share/Constants/Funds/FundFieldConstants.cs`, theo data-model.md

## Phase 2: Foundational

**Mục đích**: bảng, khóa dòng, quyền, và API xóa tài khoản biết tới quỹ. Chặn mọi user story.

### Nền dữ liệu

- [X] T004 [P] Tạo `FundEntity : BaseEntity` ở `Core/Project.SoQuy.Domain/Entities/Funds/FundEntity.cs`; `RequiresApproval` khởi tạo `true` trong mã theo data-model.md `FundEntity.RequiresApproval`. Không thêm navigation property
- [X] T005 [P] Tạo `FundMemberEntity : BaseEntity` ở `Core/Project.SoQuy.Domain/Entities/Funds/FundMemberEntity.cs` theo data-model.md, mục "Thành viên"
- [X] T006 [P] Tạo `FundChange` (`Field`, `Old`, `New`) ở `Core/Project.SoQuy.Domain/Models/Funds/FundChange.cs` và `FundAuditLogEntity` (không kế thừa `BaseEntity`, `Changes` là danh sách `FundChange`) ở `Core/Project.SoQuy.Domain/Entities/Funds/FundAuditLogEntity.cs`
- [X] T007 [P] Cấu hình EF bảng `Funds` ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Configurations/Funds/FundEntityConfiguration.cs`, mỗi trường theo đúng định nghĩa ở data-model.md: `FundEntity.Id`, `FundEntity.Name`, `FundEntity.Type`, `FundEntity.CustomTypeName`, `FundEntity.Description`, `FundEntity.ImageStoredFileName` (dùng `StorageConstants.StoredFileNameMaxLength`), `FundEntity.RequiresApproval`, `FundEntity.OwnerUserId`, `FundEntity.Balance`, `FundEntity.FirstTransactionAt`, `FundEntity.CreateRequestId`, `FundEntity.IsDeleted` (query filter). Độ dài lấy từ `FundFieldConstants`
- [X] T008 [P] Cấu hình EF bảng `FundMembers` ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Configurations/Funds/FundMemberEntityConfiguration.cs`, mỗi trường theo đúng định nghĩa ở data-model.md: `FundMemberEntity.Id`, `FundMemberEntity.FundId`, `FundMemberEntity.UserId`, `FundMemberEntity.DisplayName`, `FundMemberEntity.AccountDeletedAt`; UNIQUE `(FundId, UserId)`, query filter xóa mềm
- [X] T009 [P] Cấu hình EF bảng `FundAuditLogs` ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Configurations/Funds/FundAuditLogEntityConfiguration.cs`, mỗi trường theo đúng định nghĩa ở data-model.md: `FundAuditLogEntity.Id`, `FundAuditLogEntity.FundId`, `FundAuditLogEntity.ActorMemberId`, `FundAuditLogEntity.Action`, `FundAuditLogEntity.Changes`, `FundAuditLogEntity.CreatedAt`. `Changes` có value converter và value comparer, khóa JSON viết thường `field`, `old`, `new`
- [X] T010 Thêm ba `DbSet` ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Context/SoQuyDbContext.cs`. Viết interface ở `Core/Project.SoQuy.Domain/Repositories/Funds/` (`IFundRepository.cs`, `IFundMemberRepository.cs`, `IFundAuditLogRepository.cs`), repository ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Funds/` (`FundRepository.cs`, `FundMemberRepository.cs`, `FundAuditLogRepository.cs`), đăng ký ở `AddBusinessMySqlFactory` trong `Infrastructure/Project.SoQuy.Infrastructure.MySql/MySqlFactory.cs`:
  - `IFundRepository.GetForUpdateAsync(fundId)`: `FromSql` với `SELECT * … WHERE Id = … AND IsDeleted = 0 FOR UPDATE`, **phải** kèm `IgnoreQueryFilters()` và lấy kết quả bằng `ToListAsync`. Query filter hoặc `FirstOrDefaultAsync` sẽ làm EF bọc câu khóa vào truy vấn con
  - `IFundRepository.GetAsync(fundId)`: `AsNoTracking`, dùng khi kiểm quyền trước lúc mở transaction
  - `IFundMemberRepository.GetByUserAsync(fundId, userId)`: dòng thành viên của người gọi
  - `IFundAuditLogRepository` chỉ có `AddAsync`, không kế thừa `IRepositoryBase` vì khóa là `bigint` và nhật ký không được sửa, xóa
- [X] T011 [P] Test mô hình EF (dựng `SoQuyDbContext` với chuỗi kết nối giả, không mở kết nối) ở `Tests/Project.SoQuy.Application.Tests/Infrastructure/MySql/FundModelTests.cs`: FK RESTRICT / CASCADE, hai UNIQUE, `Balance` `decimal(18,0)`, `Changes` kiểu `json` và đọc ghi lại đúng, query filter, không cột nào có `DEFAULT`
- [X] T012 Tạo migration `AddFunds` ở `Infrastructure/Project.SoQuy.Infrastructure.MySql/Migrations/` (lệnh ở `CLAUDE.md`; API đang chạy thì thêm `--configuration Release`). Đọc lại `Up` / `Down` theo mục "Migration `AddFunds`" của data-model.md. **KHÔNG áp dụng, KHÔNG chạy Auth API** vì Auth tự áp migration khi khởi động (xem T047)

### Xóa tài khoản, làm trước khi có cách tạo quỹ

- [X] T013 Sửa `Core/Project.SoQuy.Domain/Repositories/Auths/IAccountDeletionRepository.cs` và `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Auths/AccountDeletionRepository.cs` theo data-model.md mục "Trong 001", mọi câu đều `IgnoreQueryFilters()`:
  - `LockOwnedFundsAsync(userId)`: bước 1, `FOR UPDATE` theo `Id` tăng dần, gồm quỹ đã xóa mềm; trả danh sách `Id`
  - `HasOwnedFundWithOtherAccountsAsync(userId)`: điều kiện của bước 2, chỉ xét quỹ chưa xóa
  - `DeleteUserAndDataAsync` nhận thêm `DateTime now` và làm bước 3, 4, 5. `FundMemberEntity.DisplayName` lấy `FullName` cắt theo `FundFieldConstants.MemberDisplayNameMaxLength`; `FundMemberEntity.UserId` và `FundMemberEntity.AccountDeletedAt` theo data-model.md
- [X] T014 Sửa `DeleteAccountAsync` ở `Core/Project.SoQuy.Application/Services/Business/UserService.cs`: thêm `internal Func<DateTime> Clock` (UTC). Trong transaction, `LockOwnedFundsAsync` phải chạy **trước** `GetStoredFileNamesAsync`; còn người khác có tài khoản → 409 / 3138 và rollback. Sau commit gọi thêm `FileStorage.DeleteOwnerAsync(fundId)` cho từng quỹ đã xóa, lỗi chỉ ghi log. Cập nhật XML doc ở `Core/Project.SoQuy.Application.Contract/Services/Business/IUserService.cs` và bảng mã lỗi ở `Presentation/SoQuy.Controller.Business/Controllers/UserController.cs`
- [X] T015 Sửa `Tests/Project.SoQuy.Application.Tests/Services/Business/UserServiceDeleteAccountTests.cs`: các test cũ theo chữ ký mới; thứ tự begin → khóa quỹ → lấy tệp → xóa → commit → xóa tệp; có người khác → 3138, rollback, không xóa dữ liệu và tệp; không có quỹ → như cũ; thư mục của từng quỹ được dọn sau commit và dọn lỗi vẫn thành công

### Quyền dùng chung

- [X] T016 Viết `EnsureMember` và `EnsureOwner` theo `contracts/fund-domain.md` mục 2 ở `Core/Project.SoQuy.Domain/Managers/Funds/IFundManager.cs`, `Core/Project.SoQuy.Domain/Managers/Funds/FundManager.cs`; đăng ký ở `AddBusinessDomainFactory` trong `Core/Project.SoQuy.Domain/DomainFactory.cs`
- [X] T017 Test quyền ở `Tests/Project.SoQuy.Application.Tests/Managers/Funds/FundManagerAccessTests.cs`: quỹ không có hoặc đã xóa, người ngoài, thành viên chỉ có tên → 404 / 3132; thành viên → 403 / 3133; chủ quỹ → qua

**Checkpoint**: build và test pass. Chưa có endpoint quỹ nào; `DELETE /api/User` đã xử lý đủ ba bảng mới.

## Phase 3: US1 - Tạo quỹ mới (P1, MVP)

**Goal**: người đã đăng nhập tạo được quỹ với tên, loại, mô tả và thấy quỹ trong danh sách. Ảnh của quỹ mới gửi sau bằng `PUT /{fundId}/image`,
làm ở Phase 5 theo thứ tự của plan.md; tới lúc đó `imageUrl` là `null`.

**Independent Test**: tài khoản mới tạo quỹ chỉ với tên và loại → 201, `balance = 0`, `isOwner = true`, quỹ có trong `GET /api/Funds`. Gửi lại cùng `requestId` → 200, cùng `id`.

- [X] T018 [P] [US1] Tạo DTO ở `Core/Project.SoQuy.Application.Contract/DTOs/Funds/`, theo `contracts/funds-api.md`:
  - `CreateFundDto.cs`: `RequestId`, `Name`, `Type`, `Description`. `Type` là `FundType?` để phân biệt thiếu (107) với sai giá trị (110). `RequestId` thiếu hoặc là GUID rỗng → 107. Chuỗi bỏ dấu cách hai đầu ngay khi gán để `[MaxLength]` đo sau khi bỏ, đúng data-model.md `FundEntity.Name` và `FundEntity.Description`
  - `FundDetailDto.cs`, `FundSummaryDto.cs`: các trường của hợp đồng, trừ `customTypeName`, `requiresApproval` (T026), `isTypeLocked` (T031), `deleteBlockReason` (T042)
  - `CreateFundResultDto.cs`: `Fund` và `Created` để controller chọn 201 hay 200
- [X] T019 [P] [US1] Tạo `FundInfo` (thông tin người dùng nhập) ở `Core/Project.SoQuy.Domain/Models/Funds/FundInfo.cs` và `FundOverview` (quỹ, tên chủ quỹ) ở `Core/Project.SoQuy.Domain/Models/Funds/FundOverview.cs`. Thêm vào `Core/Project.SoQuy.Domain/Repositories/Funds/IFundRepository.cs` và `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Funds/FundRepository.cs`, đều `AsNoTracking`:
  - `GetOverviewAsync(fundId, userId)`: một truy vấn, điều kiện thành viên nằm trong truy vấn; `null` khi không phải thành viên. Tên chủ quỹ đọc từ `AspNetUsers.FullName`
  - `GetByUserAsync(userId)`: một truy vấn, mới tham gia trước
  - `GetByCreateRequestAsync(requestId, ownerUserId)`: quỹ chưa xóa của chính người gọi
- [X] T020 [US1] Thêm vào `Core/Project.SoQuy.Domain/Managers/Funds/IFundManager.cs` và `FundManager.cs` phần tạo quỹ, thành viên chủ quỹ và nhật ký `Created`, nhận `now` từ service. Chuẩn hóa và giá trị ban đầu theo data-model.md: `FundEntity.Name`, `FundEntity.Description`, `FundEntity.Balance`, `FundEntity.FirstTransactionAt`, `FundEntity.OwnerUserId`, `FundEntity.CreateRequestId`, `FundMemberEntity.DisplayName`, `FundAuditLogEntity.ActorMemberId`, `FundAuditLogEntity.Changes` (chỉ trường có giá trị, `old = null`). `CreatedAt` của cả ba bản ghi gán bằng `now`; `CreatedBy` để `null`
- [X] T021 [US1] Thêm `FundMapping()` ở `Core/Project.SoQuy.Application/SoQuyAutoMapper.cs`: `CreateFundDto` → `FundInfo`, `FundOverview` → `FundDetailDto`, `FundEntity` → `FundSummaryDto`. `createdAt` gắn `DateTimeKind.Utc` để JSON có `Z`; `IsOwner` và `ImageUrl` Ignore trong map, service gán sau
- [X] T022 [US1] Viết `Core/Project.SoQuy.Application.Contract/Services/Funds/IFundService.cs` và `Core/Project.SoQuy.Application/Services/Funds/FundService.cs` (`internal Func<DateTime> Clock`, mặc định `DateTime.UtcNow`), đăng ký ở `Core/Project.SoQuy.Application/ServiceFactory.cs`:
  - `CreateAsync`: tài khoản không còn → 1003; thêm ba bản ghi rồi `CommitAsync` một lần, không mở transaction bao ngoài. `DuplicateKeyException` → `GetByCreateRequestAsync`, có thì trả `Created = false` và không ghi đè, không có → 409 / 3137 (research.md R3)
  - `GetMineAsync`; `GetDetailAsync`, không thấy → 404 / 3132
- [X] T023 [US1] Viết `POST /`, `GET /`, `GET /{fundId}` ở `Presentation/SoQuy.Controller.Business/Controllers/FundsController.cs`: 201 kèm `Location` hoặc 200, `[ProducesResponseType]`, XML doc và bảng mã lỗi. Route không đặt ràng buộc `:guid`, để mã sai dạng vẫn trả lỗi có `errorcode`
- [X] T024 [P] [US1] Test ở `Tests/Project.SoQuy.Application.Tests/Managers/Funds/FundManagerCreateTests.cs` (giá trị ban đầu, chủ quỹ là thành viên có tài khoản, nội dung nhật ký, không có `CreatedBy`) và `Tests/Project.SoQuy.Application.Tests/Services/Funds/FundServiceCreateTests.cs` (một commit, trùng `requestId` của mình → quỹ cũ, của người khác hoặc quỹ đã xóa → 3137, hai quỹ trùng tên, tài khoản không còn → 1003)
- [X] T025 [P] [US1] Test ở `Tests/Project.SoQuy.Application.Tests/Services/Funds/FundServiceReadTests.cs` (danh sách rỗng, `isOwner`, `imageUrl`, người ngoài → 3132), `Tests/Project.SoQuy.Application.Tests/Validation/FundDtoValidationTests.cs` (kịch bản 2, 3, 5 của quickstart.md; tên 60 ký tự kèm dấu cách hai đầu hợp lệ; `requestId` rỗng) và `Tests/Project.SoQuy.Application.Tests/Mappings/SoQuyAutoMapperTests.cs` (`createdAt` là UTC)

**Checkpoint**: US1 chạy độc lập. Kịch bản 1, 2, 5, 6, 8 của quickstart.md có test tự động; kịch bản 7 chờ MySQL thật (T049).

## Phase 4: US2 - Chọn loại quỹ và quy tắc thu chi (P1)

**Goal**: lưu và trả tên loại tự đặt và quy tắc duyệt. Biểu tượng, màu và câu chọn sẵn do app lo; khoản thu chi thuộc CHI-01, MB-04.

**Independent Test**: tạo mỗi loại một quỹ, không gửi `requiresApproval` → đều `true`. Loại 5 kèm "Quỹ từ thiện" → trả đúng tên; loại 5 để trống hoặc loại 1 kèm tên loại → `null`. API không có trường nào về hạng mục chi.

- [X] T026 [P] [US2] Thêm `CustomTypeName` và `RequiresApproval` (không gửi → `true`) vào `CreateFundDto.cs`, cả hai trường vào `FundDetailDto.cs`, `CustomTypeName` vào `FundSummaryDto.cs`, ở `Core/Project.SoQuy.Application.Contract/DTOs/Funds/`; giới hạn theo data-model.md `FundEntity.CustomTypeName`
- [X] T027 [US2] Thêm hai trường vào `Core/Project.SoQuy.Domain/Models/Funds/FundInfo.cs`; `Core/Project.SoQuy.Domain/Managers/Funds/FundManager.cs` chuẩn hóa tên loại và ghi cả hai vào nhật ký `Created`, theo data-model.md `FundEntity.CustomTypeName` và `FundEntity.RequiresApproval`; cập nhật map ở `Core/Project.SoQuy.Application/SoQuyAutoMapper.cs`
- [X] T028 [P] [US2] Test ở `Tests/Project.SoQuy.Application.Tests/Managers/Funds/FundManagerTypeTests.cs`: đủ năm loại, tên loại tự đặt, để trống, bị bỏ khi loại khác 5, quy tắc `true` và `false`
- [X] T029 [P] [US2] Bổ sung `Tests/Project.SoQuy.Application.Tests/Validation/FundDtoValidationTests.cs` (tên loại 30 / 31, không gửi quy tắc → `true`) và `Tests/Project.SoQuy.Application.Tests/Services/Funds/FundServiceCreateTests.cs` (chi tiết trả đúng hai trường)

**Checkpoint**: kịch bản 3, 4 của quickstart.md có test. US2.4, US2.5, US2.8 chờ tính năng khác.

## Phase 5: US3 - Sửa thông tin quỹ (P2)

**Goal**: chủ quỹ sửa tên, loại, mô tả, quy tắc và ảnh; loại khóa từ giao dịch đầu tiên.

**Independent Test**: sửa một quỹ chưa có giao dịch → lưu, nhật ký đúng trường đã đổi. Gán `FirstTransactionAt` rồi đổi loại → 409 / 3134, không lưu gì; chỉ đổi tên → 200. Thành viên khác → 403, người ngoài → 404.

### Thông tin

- [X] T030 [P] [US3] Tạo `Core/Project.SoQuy.Application.Contract/DTOs/Funds/UpdateFundDto.cs`: quy tắc như `CreateFundDto` nhưng không có `RequestId` và `RequiresApproval` bắt buộc; giới hạn theo data-model.md `FundEntity.Name`, `FundEntity.CustomTypeName`, `FundEntity.Description`
- [X] T031 [US3] Thêm `isTypeLocked` vào `Core/Project.SoQuy.Application.Contract/DTOs/Funds/FundDetailDto.cs`, suy từ data-model.md `FundEntity.FirstTransactionAt`; thêm map này và `UpdateFundDto` → `FundInfo` ở `Core/Project.SoQuy.Application/SoQuyAutoMapper.cs`
- [X] T032 [US3] Thêm `EnsureTypeEditable` và hàm sửa thông tin vào `Core/Project.SoQuy.Domain/Managers/Funds/IFundManager.cs`, `FundManager.cs`: so giá trị đã chuẩn hóa, kiểm khóa loại **trước khi** gán bất kỳ trường nào, trả danh sách `FundChange` chỉ gồm trường thật sự đổi theo data-model.md `FundAuditLogEntity.Changes`
- [X] T033 [US3] Thêm `UpdateAsync` vào `Core/Project.SoQuy.Application.Contract/Services/Funds/IFundService.cs` và `Core/Project.SoQuy.Application/Services/Funds/FundService.cs` theo bốn bước ở `contracts/fund-domain.md` mục 1, `GetForUpdateAsync` là câu đọc đầu tiên trong transaction; không đổi gì → 200, không ghi `UpdatedAt` và nhật ký; lỗi → rollback
- [X] T034 [US3] Thêm `PUT /{fundId}` kèm bảng mã lỗi ở `Presentation/SoQuy.Controller.Business/Controllers/FundsController.cs`
- [X] T035 [P] [US3] Test ở `Tests/Project.SoQuy.Application.Tests/Managers/Funds/FundManagerUpdateTests.cs`, `Tests/Project.SoQuy.Application.Tests/Services/Funds/FundServiceUpdateTests.cs` và `Tests/Project.SoQuy.Application.Tests/Validation/FundDtoValidationTests.cs`: kịch bản 9 – 12, 15, 16 của quickstart.md; khóa loại cả khi chỉ đổi tên loại; khóa dòng trước khi đọc thành viên; mọi nhánh lỗi đều rollback và không commit; thiếu `requiresApproval` → 107

### Ảnh quỹ (phục vụ cả US1)

- [X] T036 [P] [US3] Thêm `StorageArea.Funds` → thư mục `funds` ở `Core/Project.SoQuy.Domain.Share/Enums/Storage/StorageArea.cs`, `Core/Project.SoQuy.Domain.Share/Constants/Storage/StorageConstants.cs` và mẫu khóa ở `Infrastructure/Project.SoQuy.Storage/LocalFileStorage.cs`; sửa XML doc `ownerId` là người dùng hoặc quỹ ở `Core/Project.SoQuy.Domain/Storage/IFileStorage.cs`; bổ sung `Tests/Project.SoQuy.Application.Tests/Infrastructure/Storage/LocalFileStorageTests.cs` (lưu khu `funds`, xóa thư mục người dùng không đụng ảnh quỹ, xóa theo `fundId`)
- [X] T037 [P] [US3] Thêm `MaxFundImageSizeBytes` = 10485760 ở `Core/Project.SoQuy.Domain.Share/Config/IStorageConfig.cs`, `Lib/Project.SoQuy.Host.Base/Configs/StorageConfig.cs`, `Config/storage.json`; thêm overload `ValidateUploadAsync` nhận giới hạn ở `Core/Project.SoQuy.Domain/Managers/Base/IImageUploadManager.cs`, `ImageUploadManager.cs`, overload cũ giữ 5 MB; test ở `Tests/Project.SoQuy.Application.Tests/Managers/Base/ImageUploadManagerTests.cs`
- [X] T038 [US3] Tạo `UpdateFundImageDto.cs` (form, field `image`) và `FundImageUploadDto.cs` ở `Core/Project.SoQuy.Application.Contract/DTOs/Funds/`, map sang `ImageUploadFile` ở `Core/Project.SoQuy.Application/SoQuyAutoMapper.cs`; thêm hàm đặt và gỡ ảnh vào `Core/Project.SoQuy.Domain/Managers/Funds/IFundManager.cs`, `FundManager.cs` theo data-model.md `FundEntity.ImageStoredFileName` và `FundAuditLogEntity.Changes` (trường `image`)
- [X] T039 [US3] Thêm `SetImageAsync` và `RemoveImageAsync` vào `Core/Project.SoQuy.Application.Contract/Services/Funds/IFundService.cs` và `Core/Project.SoQuy.Application/Services/Funds/FundService.cs`: kiểm quyền bằng đọc `AsNoTracking` → kiểm tệp → ghi tệp vào `funds/<fundId>/` → mở transaction, khóa dòng, **kiểm quyền lại** → lưu kèm nhật ký. Lỗi → rollback và xóa tệp vừa ghi; xong mới xóa tệp cũ, lỗi chỉ ghi log. Gỡ ảnh khi vốn không có → 200, không thêm nhật ký
- [X] T040 [US3] Thêm `PUT /{fundId}/image` (giới hạn request 11 MB, theo mẫu `UpdateAvatar`) và `DELETE /{fundId}/image` ở `Presentation/SoQuy.Controller.Business/Controllers/FundsController.cs`
- [X] T041 [US3] Test ở `Tests/Project.SoQuy.Application.Tests/Services/Funds/FundServiceImageTests.cs`: kịch bản 13, 14 của quickstart.md; người ngoài và thành viên bị chặn trước khi ghi tệp; lưu DB lỗi hoặc quỹ vừa bị xóa → dọn tệp mới, giữ tệp cũ; thay ảnh vẫn có nhật ký; gỡ ảnh

**Checkpoint**: FR-001 đủ cả phần ảnh. US3 chạy độc lập với US4.

## Phase 6: US4 - Xóa quỹ tạo nhầm (P3)

**Goal**: chủ quỹ xóa mềm được quỹ trống, và thấy trước lý do khi không xóa được.

**Independent Test**: quỹ trống, quỹ chỉ có thành viên thêm bằng tên, và quỹ mà người khác đã xóa tài khoản → 204, gọi lại → 404. Quỹ đã có giao dịch → 409 / 3135. Quỹ còn người khác có `UserId` → 409 / 3136.

- [X] T042 [P] [US4] Tạo `FundDeleteBlockReason` (0, 1, 2 theo `contracts/funds-api.md`) ở `Core/Project.SoQuy.Domain.Share/Enums/Funds/FundDeleteBlockReason.cs` và thêm `deleteBlockReason` vào `Core/Project.SoQuy.Application.Contract/DTOs/Funds/FundDetailDto.cs`
- [X] T043 [P] [US4] Thêm `HasOtherAccountsAsync(fundId, ownerUserId)` và `GetByFundAsync(fundId)` vào `Core/Project.SoQuy.Domain/Repositories/Funds/IFundMemberRepository.cs`, `Infrastructure/Project.SoQuy.Infrastructure.MySql/Repositories/Funds/FundMemberRepository.cs`. "Người khác" = thành viên khác chủ quỹ **đang có** `UserId`, theo data-model.md `FundMemberEntity.UserId`; người chỉ có tên và người đã xóa tài khoản không tính
- [X] T044 [US4] Thêm `EnsureDeletable`, hàm suy ra `FundDeleteBlockReason` (dùng chung một quy tắc, vừa có giao dịch vừa có người khác → 3135) và đánh dấu xóa mềm quỹ cùng thành viên kèm nhật ký `Deleted` (`Changes` là mảng rỗng) vào `Core/Project.SoQuy.Domain/Managers/Funds/IFundManager.cs`, `FundManager.cs`, theo data-model.md `FundEntity.IsDeleted` và `FundEntity.FirstTransactionAt`
- [X] T045 [US4] Thêm `DeleteAsync` vào `Core/Project.SoQuy.Application.Contract/Services/Funds/IFundService.cs` và `Core/Project.SoQuy.Application/Services/Funds/FundService.cs` theo bốn bước khóa của `contracts/fund-domain.md`, đồng thời trả `deleteBlockReason` ở mọi `FundDetailDto` (chi tiết tối đa hai truy vấn); thêm `DELETE /{fundId}` → 204 ở `Presentation/SoQuy.Controller.Business/Controllers/FundsController.cs`. Tệp ảnh giữ lại tới khi chủ quỹ xóa tài khoản
- [X] T046 [US4] Test ở `Tests/Project.SoQuy.Application.Tests/Managers/Funds/FundManagerDeleteTests.cs` và `Tests/Project.SoQuy.Application.Tests/Services/Funds/FundServiceDeleteTests.cs`: kịch bản 17, 18 và phần xóa quỹ của 22 ở quickstart.md; không phải chủ quỹ → 3133, người ngoài → 3132; điều kiện đọc **sau** khi khóa; xóa mềm cả thành viên, một commit; lỗi → rollback

**Checkpoint**: đủ bốn user story; toàn bộ test pass.

## Phase 7: Polish

T047 – T049 chạm DB và tài khoản thật: **hỏi người dùng và chờ đồng ý trước khi chạy từng task**, chỉ dùng DB máy phát triển.

- [ ] T047 **Hỏi trước**: chạy Auth API để tự áp migration `AddFunds` lên MySQL máy phát triển, rồi so `SHOW CREATE TABLE` của ba bảng với `specs/001-tao-sua-quy/data-model.md`
- [ ] T048 **Hỏi trước** (cần hai tài khoản Google / Apple thật): chạy tay kịch bản 1 – 6, 8 – 11, 13 – 15, 23 của `specs/001-tao-sua-quy/quickstart.md`, thêm gỡ ảnh; kiểm tệp cũ mất khỏi đĩa ở kịch bản 13
- [ ] T049 **Hỏi trước** (sửa dữ liệu bằng SQL và xóa tài khoản thật): chạy tay kịch bản 7, 12, 16 – 22 của `specs/001-tao-sua-quy/quickstart.md`. Bật log SQL để xác nhận câu `FOR UPDATE` của T010, T013 không bị bọc trong truy vấn con và yêu cầu đến sau thật sự chờ
- [X] T050 [P] Cập nhật `CLAUDE.md` của backend: mục Business API (nhóm `Funds`, khóa dòng quỹ trước khi kiểm, `ownerId` của ảnh quỹ là `fundId`), dòng `storage.json` (`MaxFundImageSizeBytes`; thiếu giá trị này ở `Config-prod/` thì mọi ảnh quỹ bị từ chối)
- [X] T051 Chạy `dotnet build` và `dotnet test` trên `SoQuyBackend.slnx` lần cuối

## Phase 8: Trang chi tiết quỹ (spec cập nhật 2027-01-01, lần 6)

**Independent Test**: `GET /{fundId}` của quỹ mới trả `memberCount = 1`, `totalIncome = 0`, `totalExpense = 0`.

- [X] T052 Thêm `MemberCount`, `TotalIncome`, `TotalExpense` vào `FundOverview` và `FundDetailDto`; đếm người ở `FundRepository.GetOverviewAsync` trong cùng truy vấn, bỏ người có `FundMemberEntity.AccountDeletedAt`; tạo lại bằng cùng `requestId` thì đọc lại số người ở `FundService.CreateAsync` (FR-034)
- [X] T053 Test service, map và câu SQL ở `Tests/Project.SoQuy.Application.Tests/`
- [X] T054 Cập nhật `contracts/`, `research.md`, `plan.md`, `quickstart.md`, `checklists/requirements.md`; chạy `dotnet build`, `dotnet test`
- [ ] T055 BỊ CHẶN bởi CHI-01, THU, SO-01: tổng thu, tổng chi thật và tối đa 3 giao dịch gần nhất (FR-034)

## Dependencies

```text
Phase 1 → T004 – T012 (bảng) → T013 – T015 (xóa tài khoản) → T016 – T017 (quyền)
                                                                     │
                                                                     ▼
                                                                    US1 ──► US2 ──► US3
                                                                     └────► US4
T050 độc lập; T051 sau mọi story; T047 → T048, T049
```

- **US2** mở rộng DTO và hàm tạo của US1. **US3** sửa cả tên loại và quy tắc nên cần US2. **US4** chỉ cần US1.
- US3 và US4 cùng sửa `FundService.cs`, `FundManager.cs`, `FundsController.cs`, `FundDetailDto.cs`: độc lập về chức năng, nhưng một người thì làm tuần tự US3 → US4 như plan.md.
- Trong US3, T036 và T037 không chờ phần sửa thông tin; T038 – T040 làm sau T034 vì chung file.
- T047 chỉ chạy khi đã có T013 – T015: bảng có FK RESTRICT mà API xóa tài khoản chưa sửa thì sẽ lỗi khi có quỹ.

## Parallel

| Nhóm | Task làm cùng lúc |
|---|---|
| Setup | T002, T003 |
| Nền dữ liệu | T004, T005, T006; rồi T007, T008, T009 |
| US1 | T018, T019; cuối story T024, T025 |
| US2 | Cuối story T028, T029 |
| US3 | T030, T036, T037; T035 cùng lúc với T036, T037 nếu phần ảnh làm sau |
| US4 | T042 cùng T043; T046 cuối story |
| Polish | T050 cùng lúc với chạy tay |

Ví dụ US1: một người làm T018 (DTO), một người làm T019 (model đọc và repository), rồi gộp lại ở T020 – T023.

## Implementation Strategy

1. **MVP kỹ thuật**: Phase 1 + Phase 2 + US1. Tạo và xem được quỹ, xóa tài khoản không hỏng.
2. **Bản đưa cho người dùng đầu tiên**: thêm US2 (cùng P1) và ảnh quỹ T036 – T041, vì FR-001 cho phép đặt ảnh ngay khi tạo.
3. Thêm phần còn lại của US3, rồi US4. Mỗi checkpoint đều build và test trước khi đi tiếp.
4. Chạy T047 – T049 trước khi phát hành: test mock không kiểm được khóa dòng, khóa ngoại và tệp thật.
