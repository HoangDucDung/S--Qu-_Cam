# Data Model: TK-05 Xóa tài khoản

**Ngày**: 2027-01-01 | Lý do của các quyết định: [research.md](./research.md)

Ba bảng mới, một migration: `AddAccountDeletion`, chạy **sau** `AddFunds` của 001. Quỹ, thành viên và nhật ký quỹ thuộc
[001/data-model.md](../001-tao-sua-quy/data-model.md); ở đây chỉ ghi cách dùng, không định nghĩa lại và không thêm cột.

```text
AccountDeletionRequests 1 ──< AccountDeletionVerifications   (RequestId, NULL được, CASCADE)
Funds                   1 ──< FundOwnerTransfers             (FundId, CASCADE)
FundMembers             1 ──< FundOwnerTransfers             (FromMemberId, ToMemberId, CASCADE)
```

Hai bảng đầu có `UserId` nhưng **không** đặt khóa ngoại tới `AspNetUsers`: chúng phải sống qua lúc dòng tài khoản bị xóa. Cả ba kế thừa
`BaseEntity`; `CreatedBy`, `UpdatedBy` để `null` như 001. Mọi thời gian là UTC, lấy từ `Clock`.

## Yêu cầu xóa — `AccountDeletionRequestEntity` / `AccountDeletionRequests`

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `Id` | `char(36)` | Khóa chính. Mã duy nhất được ghi vào log |
| `UserId` | `char(36)` NULL, có index | Tài khoản. Về `null` khi `Completed` |
| `PendingUserId` | `char(36)`, cột sinh, **UNIQUE** | `UserId` khi `Status = Pending`, ngược lại `null`. Bảo đảm mỗi tài khoản có tối đa một yêu cầu đang chờ |
| `Status` | `int` NOT NULL | `AccountDeletionStatus` |
| `Source` | `int` NOT NULL | `AccountDeletionSource`: 1 `App`, 2 `Web` |
| `RequestedAt` | `datetime(6)` NOT NULL | Lúc ghi nhận |
| `ScheduledDeletionAt` | `datetime(6)` NOT NULL | `RequestedAt` + 14 ngày. Không bao giờ sửa |
| `CancelledAt`, `DataDeletedAt`, `CompletedAt` | `datetime(6)` NULL | Mốc của từng trạng thái |
| `RequestEmailSentAt`, `CompletionEmailSentAt` | `datetime(6)` NULL | Đã gửi email nào; chống gửi lặp |
| `CleanupPayload` | `longtext` NULL | JSON mã hóa: email, các `ownerId` cần xóa tệp, nhà cung cấp phải tự ngắt. Chỉ có ở `DataDeleted` |
| `NextAttemptAt` | `datetime(6)` NULL | Lúc tác vụ nền cần xem lại. `null` = không còn việc |
| `AttemptCount` | `int` NOT NULL | Số lần lỗi liên tiếp của việc hiện tại |
| `LeaseUntil` | `datetime(6)` NULL | Bản chạy nào đang giữ việc thì giữ tới lúc này |
| `FailedSteps` | `int` NOT NULL | Cờ: 0 không lỗi, 1 email, 2 ngắt quyền, 4 tệp. Khác 0 chỉ khi bỏ cuộc ở ngày 20 |

Index `(Status, NextAttemptAt)`.

### Chuyển trạng thái

```text
Xác nhận cuối ─► [Pending] ──tới ngày, tác vụ nền──► [DataDeleted] ──xong email, ngắt quyền, tệp──► [Completed]
                    │                                      └──tới ngày 20, còn việc lỗi──► [Completed], FailedSteps ≠ 0
                    └──đăng nhập lại và chọn giữ──► [Cancelled]
```

| Giá trị | Tên | Nghĩa với người dùng (spec) |
|---|---|---|
| 1 | `Pending` | Đang chờ |
| 2 | `Cancelled` | Đã hủy |
| 3 | `DataDeleted` | Đã xóa dữ liệu, đang dọn phần bên ngoài |
| 4 | `Completed` | Đã xong |

- Rời `Pending` chỉ bằng `UPDATE … WHERE Id = @id AND Status = 1`; 0 dòng bị đổi nghĩa là bên kia đã thắng.
- `NextAttemptAt` khi tạo = bây giờ nếu còn email 1 phải gửi, sau đó = `ScheduledDeletionAt`. Gửi email 1 lỗi thì lùi lịch, nhưng không muộn hơn
  `ScheduledDeletionAt`.

## Lần xác nhận danh tính — `AccountDeletionVerificationEntity` / `AccountDeletionVerifications`

Một dòng cho mỗi lần đăng nhập lại thành công với một nhà cung cấp. Trước khi xác nhận cuối là bằng chứng danh tính; sau đó là nơi giữ token để ngắt quyền.

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `UserId` | `char(36)` NOT NULL, có index | Tài khoản khớp `(provider, sub)` |
| `TokenHash` | `char(64)` NOT NULL, **UNIQUE** | SHA-256 hex của `verificationToken`. Không lưu token gốc |
| `Source` | `int` NOT NULL | `App` hoặc `Web`. Chỉ dùng được ở đúng nơi đã cấp |
| `Provider` | `int` NOT NULL | `ProviderLogin`: 2 Google, 5 Apple |
| `ClientId` | `varchar(200)` NOT NULL | `client_id` đã dùng khi cấp mã; thu hồi phải dùng đúng giá trị này |
| `ProviderToken` | `text` NULL | Refresh token, mã hóa. `null` = nhà cung cấp không trả, người dùng phải tự ngắt |
| `ExpiresAt` | `datetime(6)` NOT NULL, có index | Lúc tạo + 30 phút. Chỉ áp dụng khi `RequestId` là `null` |
| `RequestId` | `char(36)` NULL | FK yêu cầu xóa, gán lúc xác nhận cuối |

Vòng đời: chưa dùng mà hết hạn → tác vụ nền xóa dòng. Yêu cầu bị hủy → xóa dòng. Ngắt quyền xong hoặc tới ngày 20 → xóa dòng.

Mã hóa: AES-256-GCM, nonce ngẫu nhiên mỗi lần, `AccountDeletionConfig:EncryptionKey` (32 byte, base64). Thiếu khóa hoặc sai độ dài → API không khởi động.

## Chuyển quyền chủ quỹ — `FundOwnerTransferEntity` / `FundOwnerTransfers`

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `FundId` | `char(36)` NOT NULL | FK `Funds` |
| `FromMemberId`, `ToMemberId` | `char(36)` NOT NULL | FK `FundMembers`, không trỏ tới tài khoản (001 R2) |
| `TransferredAt` | `datetime(6)` NOT NULL | |
| `SeenAt` | `datetime(6)` NULL | Chủ quỹ mới đã xem thông báo |

Index `(ToMemberId, SeenAt)`. Mỗi lần chuyển cũng có một dòng `FundAuditLogs`: `Action = OwnerTransferred` (4), `ActorMemberId` = chủ quỹ cũ, `Changes` =
`[{ "field": "owner", "old": "<FromMemberId>", "new": "<ToMemberId>" }]`. Nhật ký là lịch sử cho cả nhóm; bảng này chỉ để báo cho chủ quỹ mới.

## Thành viên đã xóa

Không có bảng mới: là dòng `FundMembers` có `UserId = null` và `AccountDeletedAt` có giá trị.

## Xếp loại quỹ

Với mỗi quỹ chưa xóa mềm có `OwnerUserId` là người xóa. "Người nhận được" = `FundMembers` khác người xóa, `UserId` khác `null`, và tài khoản đó không có yêu
cầu `Pending`.

| Người nhận được | `FundDeletionAction` | Lúc gửi yêu cầu | Lúc xóa hẳn |
|---|---|---|---|
| Có | 1 `Transfer` | Người dùng chọn; `OwnerUserId` đổi ngay | Chỉ gặp khi có người vừa hủy yêu cầu của họ: tự chuyển cho người vào quỹ sớm nhất (`CreatedAt`, rồi `Id`) |
| Không | 2 `Delete` | Người dùng đồng ý riêng; quỹ chưa bị xóa | Xóa cứng quỹ |

Thành viên chỉ được thêm bằng tên và thành viên đã xóa tài khoản không bao giờ là người nhận được.

## Transaction ghi nhận yêu cầu

`ReadCommitted`. Mọi lời gọi Google / Apple đã xong trước khi mở transaction.

1. Khóa các quỹ có `OwnerUserId` là người xóa, theo `Id`.
2. Khóa dòng `AspNetUsers` của người xóa và mọi người được chọn, theo `Id`.
3. Đã có yêu cầu `Pending` → trả lại yêu cầu đó, không đổi gì.
4. Đọc lại tập quỹ và xếp loại. Khác quỹ đã khóa, thiếu hoặc thừa quyết định, người được chọn không còn nhận được → 3141, rollback.
5. Với mỗi quỹ chuyển: đổi `OwnerUserId`, `UpdatedAt`; thêm nhật ký và `FundOwnerTransfers`.
6. Thêm yêu cầu `Pending`, gán `RequestId` cho các lần xác nhận đã dùng.
7. Thu hồi mọi refresh token của tài khoản. Commit.

## Transaction xóa hẳn

1. `Pending → DataDeleted` bằng câu `UPDATE` có điều kiện. 0 dòng → dừng, người dùng đã hủy.
2. Khóa quỹ rồi khóa tài khoản như trên. Xếp loại lại; quỹ nào có người nhận được thì chuyển, như bước 5 ở trên.
3. Mọi `FundMembers` của người xóa: `DisplayName` = `FullName` (cắt 50 ký tự), `UserId` = `null`, `AccountDeletedAt` = bây giờ.
4. Xóa cứng mọi quỹ còn `OwnerUserId` là người xóa, **gồm quỹ đã xóa mềm**. Thành viên, nhật ký, `FundOwnerTransfers` và dữ liệu thu chi mất theo `CASCADE`.
5. Ghi `CleanupPayload`: email, `ownerId` = tài khoản và các quỹ vừa xóa, nhà cung cấp còn trong `AspNetUserLogins` mà không có token.
6. Xóa `RefreshTokens`, `AspNetUsers` (đăng nhập, quyền, claim mất theo). Commit.

`Funds.Balance`, `FirstTransactionAt` và mọi dòng trỏ tới `FundMembers.Id` của quỹ còn lại không bị chạm tới (FR-017, SC-004). FK RESTRICT của `OwnerUserId` khiến DB từ chối
bước 6 nếu còn sót quỹ nào (SC-005).

## Khi hoàn tất

`Completed`: `UserId` = `null` ở **mọi** yêu cầu của tài khoản, kể cả yêu cầu cũ đã hủy; `CleanupPayload` = `null`; không còn dòng `AccountDeletionVerifications` nào. Dòng yêu cầu
còn lại chỉ có các mốc thời gian, nơi gửi và trạng thái.

## Giới hạn — `AccountDeletionConstants` (Domain.Share)

| Hằng | Giá trị |
|---|---|
| `GracePeriodDays` | 14 |
| `MaxCompletionDays` | 20 |
| `VerificationMinutes` | 30 |
| `AuthorizationCodeMaxLength` | 4096 |
| `VerificationTokenMaxLength` | 128 |
| `MaxFundDecisions` | 500 |

## Migration `AddAccountDeletion`

1. Tạo `AccountDeletionRequests`, `AccountDeletionVerifications`, `FundOwnerTransfers`, kèm FK và index.
2. Cột sinh `PendingUserId`: `IF(Status = 1, UserId, NULL)` STORED. Đọc lại tệp sinh ra; provider không sinh đúng thì viết bằng `migrationBuilder.Sql`.
3. Không đụng bảng cũ, không có dữ liệu cần chuyển. `Down` xóa ba bảng; **mọi yêu cầu đang chờ bị mất** và tài khoản trở lại dùng được.

**Auth API tự áp migration khi khởi động.**
