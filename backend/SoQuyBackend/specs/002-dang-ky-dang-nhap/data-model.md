# Data Model: TK-01 Đăng ký, đăng nhập

**Ngày**: 2027-01-01 | Lý do của các quyết định: [research.md](./research.md)

Không có bảng mới. Một migration: `AddLoginSessions`.

## Tài khoản — `UserEntity` / `AspNetUsers`

| Trường | Thay đổi | Quy tắc |
|---|---|---|
| `Id` | — | Guid |
| `UserName` | Giá trị | Tài khoản mới từ Google / Apple: `Id` dạng `N`. Không hiển thị |
| `FullName` | — | Bắt buộc, 1–50 ký tự sau khi bỏ dấu cách hai đầu. Khi tạo: tên từ nhà cung cấp, cắt còn 50; rỗng → "Thành viên mới". Trùng tên hợp lệ |
| `Email`, `NormalizedEmail` | **UNIQUE** trên `NormalizedEmail` | `null` hoặc email đã xác minh. Nhiều `null` hợp lệ |
| `EmailConfirmed` | Giá trị | `true` khi và chỉ khi có email đã được nhà cung cấp xác minh |
| `PasswordHash` | Không còn dùng | `null` với tài khoản mới. Cột của Identity, không xóa |
| `LegalAcceptedVersion`, `LegalAcceptedAt` | — | Bắt buộc khi tạo. Phiên bản = `LegalConstants.CurrentVersion`, giờ máy chủ (UTC) |
| `AvatarUrl` | Không còn nhận từ Google | Chỉ từ ảnh người dùng tự tải |
| `CreatedAt` | — | Giờ máy chủ |

Index `EmailIndex` đang có (không duy nhất) được đổi thành duy nhất, không tạo index thứ hai.

## Cách đăng nhập — `AspNetUserLogins`

| Trường | Quy tắc |
|---|---|
| `LoginProvider` | `Google` hoặc `Apple` |
| `ProviderKey` | `sub` trong ID token |
| `UserId` | FK, xóa theo tài khoản |

- Khóa chính `(LoginProvider, ProviderKey)`: một danh tính chỉ thuộc một tài khoản.
- Một tài khoản có tối đa một `Google` và một `Apple`. Quy tắc này kiểm ở Manager.

## Phiên đăng nhập — `RefreshTokenEntity` / `RefreshTokens`

Một phiên là các dòng cùng `SessionId`.

| Trường | Thay đổi | Quy tắc |
|---|---|---|
| `SessionId` | **Mới**, `char(36)` NOT NULL, có index | Sinh khi đăng nhập, giữ nguyên khi làm mới. Là claim `sid` |
| `ReplacedByTokenId` | **Mới**, `char(36)` NULL | `Id` của token kế nhiệm. `null` = chưa bị thay |
| `ExpiresAt` | Giá trị | `CreatedAt` + 10 năm |
| `IsRevoked` | — | `true` khi bị thay hoặc thu hồi |

Còn lại giữ nguyên. Phiên còn hiệu lực khi có ít nhất một dòng `IsRevoked = false` thuộc đúng `UserId`.

### Chuyển trạng thái

```text
Đăng nhập ─► [Đang dùng] ──làm mới──► [Đã thay] + token mới [Đang dùng]
                 │
                 ├─ đăng xuất máy này ─► cả phiên [Thu hồi]
                 └─ xóa tài khoản ──► mọi phiên bị xóa

Gửi lại token [Đã thay]:
  kế nhiệm còn [Đang dùng] ─► thu hồi kế nhiệm, cấp cặp mới (cùng phiên)
  kế nhiệm đã thay / thu hồi ─► thu hồi cả phiên này, lỗi 1013
Gửi lại token [Thu hồi], không có kế nhiệm ─► thu hồi cả phiên này, lỗi 1012
```

## Xác nhận khi đăng ký

Không có bảng riêng: nằm ở `LegalAcceptedVersion` và `LegalAcceptedAt`, ghi cùng lúc tạo tài khoản ở `login/*`. Người dùng đồng ý
bằng cách bấm tiếp tục ở màn đăng nhập (FR-006). Hủy ở Google / Apple thì không có yêu cầu nào tới máy chủ, không dòng nào được ghi.

## Quy tắc tìm tài khoản — `login/*`

| Trường hợp | Xử lý | `isNewAccount` |
|---|---|---|
| Khớp `(provider, sub)` | Đăng nhập, không ghi đè dữ liệu | `false` |
| Email đã xác minh, khớp tài khoản `EmailConfirmed`, chưa có provider này | Nối và đăng nhập | `false` |
| Như trên, nhưng tài khoản đã có provider này với `sub` khác | Tạo mới, `Email = null` | `true` |
| Email đã xác minh, chỉ khớp tài khoản **chưa** xác thực email | Gỡ email khỏi tài khoản cũ, tạo mới với email đó | `true` |
| Email chưa xác minh hoặc không có | Tạo mới, `Email = null` | `true` |
| Email đã xác minh, chưa ai dùng | Tạo mới với email đó | `true` |

Tài khoản bị khóa → 401 / 1024 ở mọi trường hợp đăng nhập.

## Migration `AddLoginSessions`

1. Thêm `SessionId` cho phép `NULL`, điền `SessionId = Id` cho dòng cũ, rồi đổi thành `NOT NULL`. Thêm index.
2. Thêm `ReplacedByTokenId`.
3. Đổi `EmailIndex` thành duy nhất.

- Trước khi áp dụng, kiểm email trùng. Có dòng trùng thì dừng và hỏi, không tự xóa:
  ```sql
  SELECT NormalizedEmail, COUNT(*) FROM AspNetUsers
  WHERE NormalizedEmail IS NOT NULL GROUP BY NormalizedEmail HAVING COUNT(*) > 1;
  ```
- **Auth API tự áp migration khi khởi động**, nên phải kiểm trước khi chạy bản mới.
- `Down` bỏ hai cột và trả `EmailIndex` về không duy nhất.

## Xóa tài khoản

`AccountDeletionRepository` đã xóa `RefreshTokens`; `AspNetUserLogins` xóa theo ở DB. Không cần sửa.
