# Contract: Thay đổi ở Auth API

Gốc: `/api/Auth` (cổng 5362). Bổ sung cho [auth-api.md của TK-01](../../002-dang-ky-dang-nhap/contracts/auth-api.md); những gì không nhắc ở đây giữ nguyên.

## `login/google`, `login/apple`, `register/google`, `register/apple` — thêm kết quả thứ ba

Tài khoản đang chờ xóa → 200, **không có token**, không đổi gì ở yêu cầu xóa:

```json
{
  "accessToken": "", "refreshToken": "", "userId": "00000000-0000-0000-0000-000000000000",
  "fullName": "Nguyễn An", "email": "an@example.com",
  "requiresRegistration": false, "legalVersion": "", "roles": [],
  "pendingDeletion": { "requestedAt": "2027-01-01T08:40:00Z", "scheduledDeletionAt": "2027-01-15T08:40:00Z" }
}
```

`pendingDeletion` là `null` ở mọi trường hợp khác. App phải xét theo thứ tự: `pendingDeletion` → `requiresRegistration` → đã đăng nhập.

Tài khoản bị khóa do vi phạm vẫn là 401 / 1024, xét trước `pendingDeletion`.

## POST `/cancel-deletion/google`, POST `/cancel-deletion/apple` — mới

Ẩn danh. Gọi khi người dùng chọn **giữ tài khoản**. Body như `login/google` và `login/apple`, gửi lại đúng ID token vừa dùng.

| Tình huống | Kết quả |
|---|---|
| Có yêu cầu đang chờ | Hủy yêu cầu, xóa token ngắt quyền đã giữ, trả 200 **đã đăng nhập** (có token) |
| Yêu cầu đã được hủy trước đó (bấm hai lần) | 200 đã đăng nhập |
| Vừa bị xóa hẳn, không còn tài khoản | 200 `requiresRegistration = true` |
| ID token sai hoặc hết hạn | 401 / 1002, đăng nhập lại |
| Không lấy được khóa của Google / Apple | 503 / 1025 |

Sau khi hủy: hồ sơ, lịch sử và quỹ chỉ có mình trở lại như trước vì chưa từng bị đổi. Quỹ đã chuyển quyền giữ chủ mới, người này là thành viên (FR-013).

Chọn **để yêu cầu tiếp tục**: app không gọi gì.

## POST `/reauth/apple/callback` — mới

Ẩn danh, chỉ để Apple gọi khi xác nhận danh tính trên Android. Giống `login/apple/callback`, khác hai điểm:

- Có chuyển tiếp `code`: 302 về `AppleConfig:AppReturnUrl` với `state`, `code`, sau dấu `#`.
- Không trả `id_token` và `name`; máy chủ lấy danh tính từ `code` ở bước `verification`.

`code` bị app khác chặn được cũng không đổi được: cần khóa bí mật của máy chủ, và endpoint `verification` đòi access token của chính tài khoản đó cùng nonce gốc. Địa chỉ này phải
được khai báo ở Services ID và ở `AppleConfig:AndroidReauthRedirectUri`. Không ghi `code` vào log. `login/apple/callback` **vẫn không** chuyển tiếp `code`.

## POST `/refresh-token`

Tài khoản đang chờ xóa → 401 / 1012. Mọi phiên đã bị thu hồi lúc ghi nhận yêu cầu.

## Kiểm phiên ở mỗi yêu cầu

Auth và Business API trả 401 cho mọi access token của tài khoản đang chờ xóa. Không thêm lượt truy vấn.

## Việc phía app

- Thêm `/auth/cancel-deletion/google` và `/auth/cancel-deletion/apple` vào danh sách endpoint công khai ở `lib/apiClient.ts`.
- Link trả về `soquy://auth/apple` dùng chung; app phân biệt bằng `state` do mình tạo.
