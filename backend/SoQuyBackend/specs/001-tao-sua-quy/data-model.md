# Data Model: Q-01 Tạo và sửa quỹ

**Ngày**: 2027-01-01 | Lý do của các quyết định: [research.md](./research.md)

Ba bảng mới, một migration: `AddFunds`. Tính năng này **sở hữu** mô hình quỹ, thành viên, chủ quỹ và nhật ký quỹ; tính năng khác
dùng lại theo [contracts/fund-domain.md](./contracts/fund-domain.md).

```text
AspNetUsers 1 ──< Funds            (OwnerUserId, RESTRICT)
AspNetUsers 1 ──< FundMembers      (UserId, NULL được, RESTRICT)
Funds       1 ──< FundMembers      (FundId, CASCADE)
Funds       1 ──< FundAuditLogs    (FundId, CASCADE)
FundMembers 1 ──< FundAuditLogs    (ActorMemberId, CASCADE)
```

## Quỹ — `FundEntity` / `Funds`

Kế thừa `BaseEntity`.

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `Id` | `char(36)` | Khóa chính, máy chủ sinh |
| `Name` | `varchar(60)` NOT NULL | 1–60 ký tự sau khi bỏ dấu cách hai đầu. Trùng tên hợp lệ |
| `Type` | `int` NOT NULL | `FundType` |
| `CustomTypeName` | `varchar(30)` NULL | Chỉ có giá trị khi `Type = Other`. Trống → `null`, app hiển thị "Khác" |
| `Description` | `varchar(300)` NULL | Trống → `null` |
| `ImageStoredFileName` | `varchar(100)` NULL | Khóa tệp `funds/<fundId>/<guid>.<ext>`. `null` → app dùng biểu tượng của loại |
| `RequiresApproval` | `tinyint(1)` NOT NULL | Khoản thành viên ghi có cần chủ quỹ duyệt. Mặc định `true`, đặt trong mã, không đặt `DEFAULT` ở DB |
| `OwnerUserId` | `char(36)` NOT NULL | FK `AspNetUsers`, RESTRICT, có index. Chủ quỹ, đồng thời là người giữ tiền |
| `Balance` | `decimal(18,0)` NOT NULL | Việt Nam đồng. Quỹ mới = 0. 001 không có chỗ nào sửa cột này |
| `FirstTransactionAt` | `datetime(6)` NULL | Lúc khoản thu chi **đầu tiên** được ghi, ở bất kỳ trạng thái nào. Đã có giá trị thì không bao giờ về `null` |
| `CreateRequestId` | `char(36)` NOT NULL, **UNIQUE** | Mã app sinh cho một lần tạo quỹ, chống tạo trùng |
| `IsDeleted` | — | Xóa mềm. Query filter lọc mặc định |

- Thời gian ghi theo UTC, lấy từ `Clock` của service, kể cả `CreatedAt` và `UpdatedAt`.
- `CreatedBy`, `UpdatedBy` của cả ba bảng để `null`: ai làm gì đã có ở nhật ký, và không để sót mã tài khoản sau khi người đó xóa tài khoản.

### `FundType` (Domain.Share)

| Giá trị | Tên | Loại quỹ |
|---|---|---|
| 1 | `Travel` | Du lịch |
| 2 | `Club` | Câu lạc bộ |
| 3 | `Family` | Gia đình |
| 4 | `Class` | Lớp |
| 5 | `Other` | Khác |

Biểu tượng và màu nền do app suy ra từ `Type`, không lưu. Danh sách hạng mục chi theo loại do CHI-01 thêm.

## Thành viên — `FundMemberEntity` / `FundMembers`

Kế thừa `BaseEntity`. `CreatedAt` là lúc vào quỹ.

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `Id` | `char(36)` | **Mã mà giao dịch, khoản đóng và nhật ký phải trỏ tới**, không trỏ tới tài khoản |
| `FundId` | `char(36)` NOT NULL | FK `Funds`, CASCADE |
| `UserId` | `char(36)` NULL | FK `AspNetUsers`, RESTRICT, có index. `null` = không nối tài khoản nào |
| `DisplayName` | `varchar(50)` NOT NULL | Tên lưu trong quỹ, xem bên dưới |
| `AccountDeletedAt` | `datetime(6)` NULL | Lúc tài khoản của thành viên bị xóa hẳn |

- UNIQUE `(FundId, UserId)`: một tài khoản là một thành viên trong mỗi quỹ. Nhiều `null` hợp lệ.
- Không xóa cứng từng dòng; chỉ mất theo quỹ. Nhật ký và giao dịch trỏ vào đây.

### Ba dạng thành viên

| Dạng | `UserId` | `AccountDeletedAt` | Là "người khác đã tham gia" | Chọn làm chủ quỹ mới |
|---|---|---|---|---|
| Có tài khoản | có | `null` | Có | Được |
| Chỉ thêm bằng tên (TV-01) | `null` | `null` | **Không** | Không |
| Đã xóa tài khoản (TK-05) | `null` | có | **Không**, không ngăn xóa quỹ | Không |

### Tên hiển thị

- Còn nối tài khoản: đọc `AspNetUsers.FullName` hiện tại, nên đổi tên hồ sơ là mọi quỹ thấy tên mới.
- Không nối tài khoản: đọc `DisplayName`.
- Khi vào quỹ, `DisplayName` = `FullName` lúc đó, cắt ở 50 ký tự. Khi xóa hẳn tài khoản, chép lại `FullName` lần cuối rồi mới gỡ `UserId`.

## Chủ quỹ

Không có bảng hoặc cột vai trò riêng. Người có `UserId = Funds.OwnerUserId` là chủ quỹ, mọi người còn lại là thành viên.

- `OwnerUserId` là một cột NOT NULL, nên mỗi quỹ luôn có **đúng một** chủ quỹ và chuyển quyền chỉ là một lần cập nhật.
- FK RESTRICT: DB **từ chối xóa tài khoản** khi người đó còn là chủ quỹ nào. Không thể có quỹ thiếu chủ.
- Bất biến kiểm ở `FundManager`: chủ quỹ phải là thành viên có tài khoản của chính quỹ đó.
- Sprint 5 (TV-04) thêm cột vai trò vào `FundMembers` cho người giữ quỹ và người chỉ xem; `OwnerUserId` giữ nguyên.

## Nhật ký quỹ — `FundAuditLogEntity` / `FundAuditLogs`

Chỉ thêm, không sửa, không xóa từng dòng. Không kế thừa `BaseEntity` (xem Complexity Tracking trong plan).

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `Id` | `bigint` tự tăng | Cũng là thứ tự ghi |
| `FundId` | `char(36)` NOT NULL | FK `Funds`, CASCADE. Index `(FundId, Id)` |
| `ActorMemberId` | `char(36)` NOT NULL | FK `FundMembers`, CASCADE. Người làm, tên lấy từ thành viên nên còn nguyên sau khi họ xóa tài khoản |
| `Action` | `int` NOT NULL | `FundAuditAction` |
| `Changes` | `json` NOT NULL | Danh sách thay đổi của lần lưu đó |
| `CreatedAt` | `datetime(6)` NOT NULL | UTC |

`FundAuditAction`: 1 `Created`, 2 `Updated`, 3 `Deleted`. TK-05 dùng thêm 4 `OwnerTransferred`, MB-02 và CHI-01 thêm tiếp từ 5.

`Changes` là mảng `{ "field", "old", "new" }`, chỉ gồm trường thật sự đổi:

```json
[
  { "field": "name", "old": "Đà Lạt", "new": "Đà Lạt tháng 3" },
  { "field": "requiresApproval", "old": "true", "new": "false" }
]
```

| `field` | Giá trị |
|---|---|
| `name`, `description`, `customTypeName` | Nguyên văn, `null` khi trống |
| `type` | Số của `FundType` |
| `requiresApproval` | `"true"` / `"false"` |
| `image` | `"set"` hoặc `null`. Ảnh cũ bị xóa khỏi máy chủ nên nhật ký chỉ ghi có ảnh hay không |
| `owner` (TK-05) | `Id` của **thành viên** cũ và mới, không ghi tên |

Nhật ký không chứa tên, email hoặc mã tài khoản của ai.

## Trạng thái của quỹ

```text
Tạo ─► [Trống] ──có người khác tham gia──► [Có nhóm]
          │  │                                 │
          │  └──khoản đầu tiên được ghi──► [Đã có giao dịch] ◄┘
          │
          └─ chủ quỹ xóa ─► [Đã xóa mềm]
```

| Trạng thái | Cách nhận ra | Đổi loại | Xóa |
|---|---|---|---|
| Trống | `FirstTransactionAt` là `null`, không có người khác đã tham gia | Được | Được |
| Có nhóm | `FirstTransactionAt` là `null`, có người khác đã tham gia | Được | Không (3136) |
| Đã có giao dịch | `FirstTransactionAt` có giá trị | Không (3134) | Không (3135) |

Người khác đã tham gia = thành viên khác chủ quỹ **đang có** `UserId`. Người đã xóa tài khoản không tính, nên quỹ "Có nhóm" trở lại "Trống" khi người
khác cuối cùng xóa tài khoản. Khi quỹ vừa có giao dịch vừa có người khác, trả 3135.

Kiểm điều kiện và ghi phải nằm trong một transaction đã khóa dòng quỹ, xem [R4](./research.md#r4-khóa-loại-và-chặn-xóa-đúng-cả-khi-chạy-song-song).

## Giới hạn — `FundFieldConstants` (Domain.Share)

| Hằng | Giá trị |
|---|---|
| `NameMaxLength` | 60 |
| `CustomTypeNameMaxLength` | 30 |
| `DescriptionMaxLength` | 300 |
| `MemberDisplayNameMaxLength` | = `UserFieldConstants.FullNameMaxLength` (50) |

Ảnh: JPEG, PNG, WebP theo nội dung thật, tối đa 10 MB, ở `StorageConfig:MaxFundImageSizeBytes`.

## Migration `AddFunds`

1. Tạo `Funds`, `FundMembers`, `FundAuditLogs` theo thứ tự đó, kèm FK và index ở trên.
2. Không đụng bảng cũ, không có dữ liệu cần chuyển.
3. `Down` xóa ba bảng theo thứ tự ngược lại; mất toàn bộ dữ liệu quỹ.

**Auth API tự áp migration khi khởi động.** Đọc lại tệp sinh ra: `Type` không có `DEFAULT`, `Balance` là `decimal(18,0)`, `Changes` là `json`.

## Xóa tài khoản

### Trong 001: bước tạm để API xóa tài khoản đang có không hỏng

`DELETE /api/User` hiện xóa ngay. Ba bảng mới có FK RESTRICT nên phải xử lý cùng lúc, trong transaction đang có:

1. Khóa mọi quỹ của người đó (`OwnerUserId`), theo thứ tự `Id`.
2. Có quỹ chưa xóa mà còn thành viên **khác có `UserId`** → 409 / 3138, không xóa gì.
3. Với mọi dòng thành viên của người đó: `DisplayName` = `FullName`, `UserId` = `null`, `AccountDeletedAt` = bây giờ.
4. Xóa cứng mọi quỹ có `OwnerUserId` là người đó, **gồm cả quỹ đã xóa mềm**. Thành viên và nhật ký mất theo.
5. Xóa tài khoản như hiện nay. Sau khi commit, xóa ảnh của các quỹ ở bước 4.

### TK-05 dùng lại

| Việc của TK-05 | Mô hình đỡ bằng |
|---|---|
| Chuyển quyền chủ quỹ | Cập nhật `Funds.OwnerUserId` + một dòng nhật ký `OwnerTransferred`, dưới khóa dòng quỹ |
| Danh sách người chọn được | Thành viên khác có `UserId`. TK-05 lọc thêm người đang chờ xóa tài khoản |
| Quỹ không còn ai khác có tài khoản | Không có thành viên khác có `UserId` → xóa cứng ở bước 4 |
| Giữ tên, không nối tài khoản | Bước 3 |
| Ghi chú "Đã xóa tài khoản" | `AccountDeletedAt` có giá trị |
| Số tiền, nhật ký không đổi | Mọi thứ trỏ tới `FundMembers.Id`, dòng này không đổi |
| Ảnh của quỹ còn lại được giữ | Ảnh nằm ở `funds/<fundId>/`, không nằm trong thư mục của người tải lên |

Yêu cầu xóa, thời gian chờ 14 ngày và việc ngừng link mời trong lúc chờ thuộc bảng của TK-05 và TV-01, không thêm cột vào `Funds`.
