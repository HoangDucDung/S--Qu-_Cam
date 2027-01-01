# Implementation Plan: Q-01 Tạo và sửa quỹ (backend)

**Branch**: `001-tao-sua-quy` (tên tính năng; git đang ở `Dang_nhap_dang_ky`) | **Date**: 2027-01-01 | **Spec**: [spec.md](./spec.md)

## Summary

Máy chủ có quỹ lần đầu tiên: tạo, xem, sửa, đặt ảnh và xóa quỹ tạo nhầm, kèm thành viên, chủ quỹ và nhật ký.

- Người tạo là chủ quỹ và là người giữ tiền. Mỗi quỹ luôn có đúng một chủ, do cấu trúc bảng bảo đảm.
- Bấm tạo nhiều lần hoặc thử lại sau khi mất mạng chỉ ra một quỹ.
- Loại quỹ khóa và quỹ không xóa được kể từ giao dịch đầu tiên. Điều kiện được kiểm lại khi lưu, đúng cả khi có người khác thao tác cùng lúc.
- Mọi lịch sử trỏ tới **thành viên** chứ không trỏ tới tài khoản, để TK-05 xóa tài khoản mà sổ không đổi.
- API xóa tài khoản đang có được sửa tối thiểu để không để lại quỹ thiếu chủ.

- **Cập nhật 2027-01-01 (lần 6)**: chi tiết quỹ trả thêm số người, tổng thu, tổng chi cho trang chi tiết (FR-034). Không có migration. Tổng
  thu, tổng chi là 0 vì chưa có bảng giao dịch.

Ghi thu chi, duyệt, mời thành viên, đọc nhật ký và luồng xóa tài khoản đầy đủ thuộc tính năng khác; kế hoạch này chỉ đặt nền và chốt quy
tắc dùng chung ở [contracts/fund-domain.md](./contracts/fund-domain.md).

## Technical Context

**Language/Version**: C# / .NET 10

**Primary Dependencies**: ASP.NET Core, EF Core 10, AutoMapper. Không thêm gói

**Storage**: MySQL 8.4 qua `MySql.EntityFrameworkCore`, ba bảng mới, một migration. Ảnh ở `IFileStorage`, khu mới `funds`

**Testing**: xUnit + Moq, không dùng DB thật; kịch bản song song chạy tay trên MySQL

**Target Platform**: Máy chủ Linux (Docker); app iOS và Android

**Project Type**: Web service, Business API (5377). Auth API (5362) chỉ tự áp migration

**Performance Goals**: Danh sách quỹ là một truy vấn, không phụ thuộc số giao dịch. Chi tiết quỹ tối đa hai truy vấn

**Constraints**: Khóa dòng quỹ chỉ giữ trong lúc ghi DB, không giữ khi nhận hoặc ghi tệp ảnh. Ảnh tối đa 10 MB

**Scale/Scope**: 7 thao tác API, 3 bảng, 7 mã lỗi, 1 endpoint cũ đổi hành vi. Giả định mỗi người có tối đa vài chục quỹ; spec không nêu số
người dùng

Không còn mục NEEDS CLARIFICATION.

## Constitution Check

`.specify/memory/constitution.md` còn là **mẫu trống**, nên không có nguyên tắc nào để đối chiếu. Dùng `CLAUDE.md` và
`.claude/rules/` làm cổng thay thế, như TK-01.

| Cổng | Trước thiết kế | Sau thiết kế |
|---|---|---|
| Phụ thuộc `Presentation → Application → Domain ← Infrastructure` | Đạt | Đạt. `FOR UPDATE` nằm trong repository; trùng khóa dùng `DuplicateKeyException` có sẵn |
| Manager không commit, không biết HTTP | Đạt | Đạt. Manager ném `BusinessException` kèm mã HTTP như các chỗ đang có |
| Một commit cho một nghiệp vụ | Đạt | Đạt. Quỹ, thành viên và nhật ký lưu cùng lúc |
| Xóa dữ liệu nghiệp vụ là xóa mềm, gồm bản ghi con | Đạt | Đạt. Xóa cứng chỉ khi xóa tài khoản |
| Entity kế thừa `BaseEntity` | Đạt | **Lệch có lý do** với nhật ký, xem bên dưới |
| Số tiền là `decimal` khai báo rõ | Đạt | Đạt: `decimal(18,0)` |
| DTO có `[Display]` và mã lỗi 107–111 | Đạt | Đạt |
| Mã lỗi lấy số trống kế tiếp | Đạt | Đạt: 3132–3138 |
| `UserId` lấy từ token; không lộ tài nguyên của người khác | Đạt | Đạt. Người ngoài quỹ nhận 404 |
| `ownerId` của tệp lấy từ token | Đạt | **Lệch có lý do**, xem bên dưới |
| Không tải thừa rồi lọc trong service | Đạt | Đạt |
| Danh sách có thể dài thì phân trang | Đạt | Đạt. Danh sách quỹ của một người ngắn (R9) |
| Xóa tài khoản xử lý đủ dữ liệu mới | **Sẽ vi phạm nếu bỏ qua** | Đạt (R7) |
| Không đưa bí mật vào git | Đạt | Đạt |

Kết luận: qua cổng, với hai điểm lệch ở phần Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/001-tao-sua-quy/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── funds-api.md             # hợp đồng với app
│   └── fund-domain.md           # quy tắc cho CHI-01, TV-01, TK-05…
├── checklists/requirements.md
└── tasks.md                     # do /speckit-tasks tạo
```

### Source Code (từ `backend/SoQuyBackend/`)

```text
Core/
├── Project.SoQuy.Domain.Share/
│   ├── Enums/Funds/FundType.cs, FundAuditAction.cs, FundDeleteBlockReason.cs        # mới
│   ├── Constants/Funds/FundFieldConstants.cs                                        # mới
│   ├── Enums/Storage/StorageArea.cs, Constants/Storage/StorageConstants.cs          # sửa: khu funds
│   └── Config/IStorageConfig.cs                                                     # sửa: MaxFundImageSizeBytes
├── Project.SoQuy.Domain/
│   ├── Entities/Funds/FundEntity.cs, FundMemberEntity.cs, FundAuditLogEntity.cs     # mới
│   ├── Models/Funds/FundChange.cs, FundInfo.cs, FundOverview.cs                     # mới: thay đổi cho nhật ký, thông tin sửa, dữ liệu đọc
│   ├── Managers/Funds/IFundManager.cs, FundManager.cs                               # mới: tạo, sửa, quyền, khóa loại, chặn xóa
│   ├── Managers/Base/IImageUploadManager.cs, ImageUploadManager.cs                  # sửa: overload nhận giới hạn
│   ├── Repositories/Funds/IFundRepository.cs, IFundMemberRepository.cs, IFundAuditLogRepository.cs   # mới
│   ├── Repositories/Auths/IAccountDeletionRepository.cs                             # sửa: quỹ của người xóa tài khoản
│   ├── Storage/IFileStorage.cs                                                      # sửa tài liệu: ownerId là người dùng hoặc quỹ
│   └── DomainFactory.cs                                                             # sửa
├── Project.SoQuy.Application.Contract/
│   ├── DTOs/Funds/CreateFundDto.cs, UpdateFundDto.cs, UpdateFundImageDto.cs, FundImageUploadDto.cs,
│   │             FundDetailDto.cs, FundSummaryDto.cs, CreateFundResultDto.cs        # mới
│   └── Services/Funds/IFundService.cs                                               # mới
└── Project.SoQuy.Application/
    ├── Services/Funds/FundService.cs                                                # mới
    ├── Services/Business/UserService.cs                                             # sửa: xóa tài khoản (R7)
    └── SoQuyAutoMapper.cs, ServiceFactory.cs                                        # sửa
Infrastructure/
├── Project.SoQuy.Infrastructure.MySql/
│   ├── Configurations/Funds/Fund…, FundMember…, FundAuditLogEntityConfiguration.cs  # mới
│   ├── Repositories/Funds/FundRepository.cs, FundMemberRepository.cs, FundAuditLogRepository.cs      # mới
│   ├── Repositories/Auths/AccountDeletionRepository.cs                              # sửa (R7)
│   ├── Context/SoQuyDbContext.cs, MySqlFactory.cs                                   # sửa
│   └── Migrations/…_AddFunds.cs                                                     # mới
└── Project.SoQuy.Storage/LocalFileStorage.cs                                        # sửa: mẫu khóa nhận funds
Lib/
├── Project.SoQuy.Host.Base/Configs/StorageConfig.cs                                 # sửa
└── Project.SoQuy.Libs/Constants/ErrorCode/, ErrorMessage/                           # sửa: 3132–3138
Presentation/
└── SoQuy.Controller.Business/Controllers/FundsController.cs                         # mới; UserController.cs sửa bảng mã lỗi
Config/storage.json                                                                  # sửa
CLAUDE.md                                                                            # sửa: mục Business API, StorageConfig
Tests/Project.SoQuy.Application.Tests/                                               # Managers/Funds/, Services/Funds/, sửa test xóa tài khoản và kho tệp
```

**Structure Decision**: Giữ nguyên các project hiện có, thêm nhóm `Funds` ở từng tầng. Endpoint nằm ở Business API theo `CLAUDE.md`.

## Thứ tự làm

Mỗi bước build được và test pass trước khi sang bước sau.

1. **Nền dữ liệu**: enum, hằng, entity, cấu hình EF, repository, mã lỗi, migration `AddFunds`. Đọc lại tệp migration.
2. **Xóa tài khoản** (R7): làm ngay sau bảng, trước khi có cách tạo quỹ, để không lúc nào API xóa tài khoản bị hỏng.
3. **Tạo và xem quỹ** (US1, US2): manager, service, `POST`, hai `GET`, chống tạo trùng, nhật ký tạo.
4. **Sửa quỹ** (US3): khóa dòng, khóa loại, quyền chủ quỹ, nhật ký sửa.
5. **Ảnh quỹ** (US1, US3): khu lưu, giới hạn 10 MB, đặt và gỡ ảnh.
6. **Xóa quỹ** (US4).
7. **Chạy tay trên MySQL** các kịch bản song song và xóa tài khoản ở [quickstart.md](./quickstart.md).
8. **Tài liệu**: `CLAUDE.md` của backend. Việc phía app: cuối [funds-api.md](./contracts/funds-api.md), người làm mobile thực hiện.

Test cũ cần sửa: `UserServiceDeleteAccountTests` (thêm nhánh quỹ), `LocalFileStorageTests` (khu mới). Test quét DTO, tham số, ánh xạ và endpoint
ẩn danh tự phủ phần mới.

## Rủi ro và phụ thuộc

- **Migration tự chạy** khi Auth API khởi động. Chỉ tạo bảng mới nên không đụng dữ liệu cũ, nhưng `Down` mất toàn bộ quỹ.
- **Quên khóa dòng quỹ** ở tính năng sau sẽ làm hỏng quy tắc khóa loại và cấm xóa. Nghĩa vụ ghi ở [fund-domain.md](./contracts/fund-domain.md); CHI-01 và TV-01
  phải đối chiếu khi lập kế hoạch.
- **`SELECT … FOR UPDATE` qua `MySql.EntityFrameworkCore`** chưa từng dùng trong dự án, và test mock không kiểm được. Phải chạy thật ở bước 7.
  Viết bằng `FromSql` không ghép thêm điều kiện LINQ và kèm `IgnoreQueryFilters()` (tự viết `IsDeleted = 0` trong SQL), để EF không bọc câu khóa vào truy vấn con.
- **TK-05 sửa cùng chỗ** (`AccountDeletionRepository`, `UserService.DeleteAccountAsync`). Làm 001 trước.
- **Ảnh 10 MB**: proxy trước máy chủ (nếu có) cũng phải cho qua 11 MB.
- Ràng buộc FK làm mọi công cụ xóa tài khoản bằng tay trong DB báo lỗi khi người đó còn quỹ. Đây là chủ ý.

## Cần người dùng quyết

Kế hoạch dùng giá trị ở cột giữa; đổi ý thì chỉ sửa đúng chỗ đó.

| Câu hỏi | Đang chọn | Phương án khác |
|---|---|---|
| Nhật ký có giữ ảnh cũ để xem lại không? | Không, chỉ ghi có ảnh hay không | Giữ tệp cũ, tốn chỗ và phải dọn khi xóa quỹ |
| Trước khi có TK-05, chủ quỹ của nhóm có người khác có được xóa tài khoản không? | Không, báo lý do | Phát hành TV-01 cùng hoặc sau TK-05 để không ai gặp |

**Đã chốt (người dùng, 2027-01-01)**: người đã tham gia rồi xóa tài khoản **không** ngăn chủ quỹ xóa quỹ.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| `FundAuditLogEntity` không kế thừa `BaseEntity` | Nhật ký chỉ thêm, không sửa, không xóa mềm, và cần thứ tự chắc chắn khi hai dòng cùng thời điểm | Kế thừa thì `Id` là Guid ngẫu nhiên, không xếp thứ tự được, và có bốn cột không bao giờ dùng |
| Tệp ảnh lưu theo `fundId` thay vì `userId` trong token | Ảnh thuộc về cả nhóm, phải còn khi người tải lên xóa tài khoản | Lưu theo người tải lên thì `DeleteOwnerAsync` xóa mất ảnh của quỹ còn hoạt động |
