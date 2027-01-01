# Implementation Plan: TK-05 Xóa tài khoản (backend)

**Branch**: `003-xoa-tai-khoan` (tên tính năng; git đang ở `Dang_nhap_dang_ky`) | **Date**: 2027-01-01 | **Spec**: [spec.md](./spec.md)

## Summary

Thay API xóa ngay đang có bằng yêu cầu xóa có 14 ngày chờ, từ ứng dụng hoặc trang web.

- Người dùng xác nhận lại danh tính bằng Google / Apple, xử lý từng quỹ, rồi xác nhận cuối. Lúc đó mọi máy bị đăng xuất và quyền chủ quỹ được chuyển ngay.
- Trong lúc chờ, tài khoản không có phiên nào. Đăng nhập lại chỉ thấy ngày xóa và hai lựa chọn; chọn giữ thì mới hủy.
- Tới ngày, tác vụ nền xóa tài khoản và quỹ không còn ai, giữ tên trong quỹ còn lại, rồi gửi email, ngắt quyền Google / Apple và xóa tệp, tự thử lại tới ngày 20.
- Trang web công khai đi cùng một luồng, cùng một service.

Bước tạm của 001 trong `DELETE /api/User` (409 / 3138) bị thay hẳn, xem [R10](./research.md#r10-bỏ-api-xóa-ngay-và-bước-tạm-của-001).

## Technical Context

**Language/Version**: C# / .NET 10; một trang HTML + JavaScript thuần

**Primary Dependencies**: ASP.NET Core (gồm `BackgroundService`), ASP.NET Core Identity, EF Core 10, AutoMapper, MailKit đang có. Không thêm gói

**Storage**: MySQL 8.4 qua `MySql.EntityFrameworkCore`; ba bảng mới, một migration. Dùng lại `Funds`, `FundMembers`, `FundAuditLogs` của 001

**Testing**: xUnit + Moq, không dùng DB hoặc HTTP thật; kịch bản song song chạy tay trên MySQL

**Target Platform**: Máy chủ Linux (Docker); app iOS, Android; trình duyệt trên điện thoại và máy tính

**Project Type**: Web service, hai API. Yêu cầu xóa, trang web, tác vụ nền ở Business (5377); đăng nhập và hủy ở Auth (5362)

**Performance Goals**: Kiểm phiên không thêm lượt truy vấn. Preview tối đa ba truy vấn, không phụ thuộc số quỹ. Xóa hẳn bắt đầu trong vòng vài phút sau ngày hẹn

**Constraints**: Hoàn tất trong 20 ngày. Không gọi mạng khi đang giữ transaction. Chờ Google / Apple tối đa 10 giây. Không ghi mã, token, email, `UserId` vào log mới

**Scale/Scope**: 13 endpoint mới, 5 endpoint đổi hành vi, 2 endpoint bị xóa, 3 bảng, 3 mã lỗi, 1 tác vụ nền, 1 trang web. Giả định mỗi người có tối đa vài chục quỹ; spec không nêu số người dùng

Không còn mục NEEDS CLARIFICATION. Điều chưa kiểm chứng được ghi là giả định ở cuối [research.md](./research.md#nguồn-bên-ngoài).

## Constitution Check

`.specify/memory/constitution.md` còn là **mẫu trống**, nên không có nguyên tắc nào để đối chiếu. Dùng `CLAUDE.md` và `.claude/rules/` làm cổng thay thế, như TK-01 và Q-01.

| Cổng | Trước thiết kế | Sau thiết kế |
|---|---|---|
| Phụ thuộc `Presentation → Application → Domain ← Infrastructure` | Đạt | Đạt. Tác vụ nền ở Presentation chỉ gọi service |
| Controller chỉ gọi Service; Manager không commit, không biết HTTP | Đạt | Đạt |
| Khóa quỹ trước, kiểm sau (001) | Đạt | Đạt. Khóa nhiều quỹ theo `Id`, rồi mới khóa tài khoản |
| Chuyện cần thành công cùng nhau nằm trong một transaction | Đạt | Đạt, hai transaction: ghi nhận và xóa hẳn |
| Xóa dữ liệu nghiệp vụ là xóa mềm | Đạt | Đạt. Xóa cứng chỉ khi xóa tài khoản, ngoại lệ đã có |
| Xóa tài khoản xử lý đủ dữ liệu mới | Đạt | Đạt. Ba bảng của chính 003 cũng không giữ lại danh tính |
| `[AllowAnonymous]` trên từng action, có trong test quét | Đạt | Đạt. Thêm 8 action vào danh sách |
| `UserId` lấy từ token, không từ client | Đạt | **Lệch có lý do** ở trang web, xem bên dưới |
| DTO có `[Display]` và mã 107–111 | Đạt | Đạt. Callback của Apple trả 302, như TK-01 |
| Mã lỗi lấy số trống kế tiếp | Đạt | Đạt: 3139–3141, sau 3132–3138 của 001 |
| Tham số mới không làm vỡ app cũ | Đạt | **Lệch có lý do**, xem bên dưới |
| Không đưa bí mật vào git | Đạt | Đạt. Khóa Google, Apple, mã hóa nạp từ user-secrets hoặc biến môi trường |

Kết luận: qua cổng, với ba điểm lệch ở phần Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/003-xoa-tai-khoan/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── account-deletion-api.md      # hợp đồng với app và trang web
│   ├── auth-api-changes.md          # đăng nhập khi đang chờ, hủy yêu cầu
│   ├── web-page.md                  # trang công khai
│   └── deletion-integration.md      # nghĩa vụ của tính năng khác, tác vụ nền, cấu hình
├── checklists/requirements.md
└── tasks.md                         # do /speckit-tasks tạo
```

### Source Code (từ `backend/SoQuyBackend/`)

```text
Core/
├── Project.SoQuy.Domain.Share/
│   ├── Enums/AccountDeletions/AccountDeletionStatus.cs, AccountDeletionSource.cs, FundDeletionAction.cs,
│   │                          AppPlatform.cs, DeletionCleanupSteps.cs                # mới
│   ├── Enums/Funds/FundAuditAction.cs                                                # sửa: OwnerTransferred = 4
│   ├── Constants/AccountDeletions/AccountDeletionConstants.cs                        # mới
│   └── Config/IAccountDeletionConfig.cs (mới), IGoogleConfig.cs, IAppleConfig.cs (sửa)
├── Project.SoQuy.Domain/
│   ├── Entities/AccountDeletions/AccountDeletionRequestEntity.cs, AccountDeletionVerificationEntity.cs   # mới
│   ├── Entities/Funds/FundOwnerTransferEntity.cs                                     # mới
│   ├── Managers/AccountDeletions/IAccountDeletionManager.cs, AccountDeletionManager.cs   # mới: token, xếp loại, kiểm quyết định, lịch thử lại
│   ├── Managers/Funds/IFundManager.cs, FundManager.cs                                # sửa: chuyển chủ quỹ kèm nhật ký
│   ├── Models/Integrations/ProviderGrant.cs, Models/AccountDeletions/…               # mới
│   ├── Integrations/Apple/IAppleService.cs, Google/IGoogleService.cs                 # sửa: đổi mã, thu hồi token
│   └── Repositories/
│       ├── AccountDeletions/IAccountDeletionRequestRepository.cs, IAccountDeletionVerificationRepository.cs   # mới
│       ├── Funds/IFundOwnerTransferRepository.cs                                     # mới
│       ├── Auths/IAccountDeletionRepository.cs                                       # sửa: tách các bước 001 để lại
│       └── Auths/IRefreshTokenRepository.cs                                          # sửa: thu hồi theo tài khoản
├── Project.SoQuy.Application.Contract/
│   ├── DTOs/AccountDeletions/…                                                       # mới, mỗi DTO một tệp
│   ├── DTOs/Auths/AuthResponseDto.cs                                                 # sửa: PendingDeletion
│   └── Services/AccountDeletions/IAccountDeletionService.cs, IAccountDeletionJobService.cs,
│                Funds/IFundOwnerTransferService.cs, Auths/IAuthService.cs            # mới / sửa
└── Project.SoQuy.Application/
    ├── Services/AccountDeletions/AccountDeletionService.cs                           # mới: preview, xác nhận danh tính, xác nhận cuối
    ├── Services/AccountDeletions/AccountDeletionJobService.cs                        # mới: email, xóa hẳn, dọn bên ngoài
    ├── Services/Funds/FundOwnerTransferService.cs                                    # mới
    ├── Services/Auths/AuthService.cs                                                 # sửa: pendingDeletion, hủy, callback
    ├── Services/Business/UserService.cs                                              # sửa: bỏ DeleteAccountAsync, IsAppleLinkedAsync
    ├── AccountDeletionPage/account-deletion.{vi,en}.html, app.js                     # mới, tài nguyên nhúng
    └── Legal/Documents/privacy.*.html                                                # sửa theo bản đã được duyệt
Infrastructure/
├── Integrations/…Google/Services/GoogleService.cs, …Apple/Services/AppleService.cs   # sửa
└── Project.SoQuy.Infrastructure.MySql/
    ├── Configurations/AccountDeletions/…, Configurations/Funds/FundOwnerTransferEntityConfiguration.cs   # mới
    ├── Repositories/AccountDeletions/…, Repositories/Funds/FundOwnerTransferRepository.cs   # mới
    ├── Repositories/Auths/AccountDeletionRepository.cs, AccountStatusChecker.cs, RefreshTokenRepository.cs   # sửa
    └── Migrations/…_AddAccountDeletion.cs                                            # mới
Lib/
├── Project.SoQuy.Host.Base/Configs/…                                                 # sửa: cấu hình mới, kiểm khóa lúc khởi động
└── Project.SoQuy.Libs/Constants/ (3139–3141, bỏ 3138), Helpers/AesGcmText.cs (mới), Emails/EmailLayout.cs (sửa)
Presentation/
├── SoQuy.Controller.Auth/Controllers/AuthController.cs                               # sửa
└── SoQuy.Controller.Business/
    ├── Controllers/AccountDeletionController.cs, AccountDeletionWebController.cs, FundOwnerTransfersController.cs   # mới
    ├── Controllers/UserController.cs                                                 # sửa: bỏ hai endpoint
    └── Workers/AccountDeletionWorker.cs                                              # mới
Config/AccountDeletion.json (mới), Google.json, Apple.json (sửa)
CLAUDE.md                                                                             # sửa
Tests/Project.SoQuy.Application.Tests/                                                # cây giống mã nguồn
```

**Structure Decision**: Giữ nguyên các project hiện có, thêm nhóm `AccountDeletions`. Tác vụ nền chạy trong Business API vì cần quỹ, tệp và email đã đăng ký ở đó.

## Thứ tự làm

**001 phải xong trước**: cả hai sửa `AccountDeletionRepository` và `UserService.DeleteAccountAsync`. Mỗi bước build được và test pass trước khi sang bước sau.

1. **Đổi mã và thu hồi** ở Google / Apple (R2, R3). Thử ngay với tài khoản thật (kịch bản 3), vì còn một giả định chưa kiểm chứng.
2. **Dữ liệu**: enum, entity, cấu hình EF, repository, mã hóa, migration `AddAccountDeletion`.
3. **Chờ và hủy** (US4): kiểm phiên, `pendingDeletion`, `cancel-deletion/*`. Làm trước khi có cách gửi yêu cầu, để không ai bị kẹt.
4. **Gửi yêu cầu** (US1, US2): preview, xác nhận danh tính, xác nhận cuối, chuyển chủ quỹ, thông báo cho chủ quỹ mới.
5. **Xóa hẳn** (US1, US3): tác vụ nền, transaction xóa hẳn, email, ngắt quyền, tệp.
6. **Bỏ API xóa ngay** và bước tạm của 001, cùng lúc với bản app mới.
7. **Trang web** (US5) và callback Apple cho Android.
8. **Chạy tay trên MySQL** các kịch bản song song ở [quickstart.md](./quickstart.md).
9. **Tài liệu**: `CLAUDE.md` của backend, chính sách quyền riêng tư bản đã duyệt. Việc phía app ở cuối từng hợp đồng, người làm mobile thực hiện.

Test cũ cần sửa: `UserServiceDeleteAccountTests` (thay bằng test của service mới), `AuthServiceTests`, `AppleServiceTests`, `GoogleServiceTests`, `SessionCheckTests`, `AnonymousEndpointTests`, `EmailLayoutTests`.

## Rủi ro và phụ thuộc

- **Khóa bí mật bắt buộc**: thiếu `ClientSecret` của Google hoặc khóa riêng của Apple thì không ai xóa được tài khoản. Phải có trước khi nộp lên cửa hàng.
- **Mất khóa mã hóa** trong 14 ngày chờ: dữ liệu vẫn xóa đúng hạn, nhưng không ngắt được quyền. Sao lưu khóa; đổi khóa phải chờ các yêu cầu cũ xong.
- **Cột sinh + UNIQUE và khóa nhiều dòng** qua `MySql.EntityFrameworkCore` chưa từng dùng trong dự án, test mock không kiểm được. Chạy thật ở bước 2 và 8.
- **Migration tự chạy** khi Auth API khởi động. Hai API phải cùng bản: Auth cũ không biết `Pending` và sẽ cấp phiên cho tài khoản đang chờ.
- **Phát hành cùng app**: app cũ gọi endpoint đã xóa và không hiểu `pendingDeletion`.
- **TV-01, CHI-01, THU-02** phải theo [deletion-integration.md](./contracts/deletion-integration.md). Quên `CASCADE` hoặc trỏ tới tài khoản sẽ làm việc xóa hẳn bị lỗi.
- **Pháp lý**: giữ tên trong quỹ, hạn 20 ngày, bản sao lưu và log cần người có chuyên môn xem trước khi phát hành (theo spec).

## Cần người dùng quyết

Kế hoạch dùng giá trị ở cột giữa; đổi ý thì chỉ sửa đúng chỗ đó.

| Câu hỏi | Đang chọn | Phương án khác |
|---|---|---|
| Tài khoản nối cả Google và Apple mà chỉ xác nhận một bên: bên kia ngắt thế nào? | Mời xác nhận thêm; bỏ qua thì hướng dẫn tự ngắt. FR-018 không đạt hoàn toàn ở trường hợp này | Lưu token của mọi người dùng từ lúc đăng nhập, sửa lại TK-01 |
| Chủ quỹ sắp bị xóa hẳn mà quỹ lại có người dùng, vì người đó vừa hủy yêu cầu của họ? | Tự chuyển cho người vào quỹ sớm nhất, có thông báo | Vẫn xóa quỹ như đã cảnh báo |
| Hủy được tới lúc nào? | Tới khi tác vụ nền bắt đầu xóa, có thể trễ vài phút sau ngày hẹn | Đúng giờ hẹn là thôi |
| Bản sao lưu DB, log và thư đã gửi giữ bao lâu? | Đề xuất tối đa 30 ngày | Người phụ trách pháp lý quyết |
| Tên miền và tên nhà phát triển trên trang web | Chưa có | Cần trước bước 7 |

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Trang web xác định tài khoản bằng `verificationToken` thay vì JWT | US5: người dùng không còn phiên và không có app. Token ngẫu nhiên, 30 phút, chỉ dùng để xóa tài khoản | Cấp phiên đăng nhập thường cho trang công khai sẽ mở toàn bộ API |
| Xóa `DELETE /api/User` và đổi kết quả `login/*` | FR-004, FR-011, FR-012 cấm xóa ngay và cấm đăng nhập là tự hủy | Giữ endpoint cũ là giữ đường xóa không cần xác nhận. App chưa có bản phát hành |
| Tác vụ nền đầu tiên của dự án, với trạng thái và lịch thử lại riêng | FR-011 cần chạy khi không có ai gọi; email và token phải sống qua lúc tài khoản bị xóa | Làm trong request thì không thể chờ 14 ngày; thêm Hangfire là thêm gói và bảng cho một việc |
