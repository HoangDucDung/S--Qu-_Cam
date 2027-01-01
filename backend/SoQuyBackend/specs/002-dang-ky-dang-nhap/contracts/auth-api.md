# Contract: Auth API

Gốc: `/api/Auth` (cổng 5362). Lỗi luôn có dạng `{ "errorcode": number, "message": string }`.

**Cập nhật 2027-01-01 (lần 2)**: bỏ bước xác nhận. `login/*` tạo tài khoản khi chưa có; `register/*` bị xóa (research R1).

## POST `/login/google` — đổi hành vi

Ẩn danh. Một luồng cho cả người mới và người cũ.

```json
{ "token": "<Google ID token>" }
```

## POST `/login/apple` — đổi hành vi

Ẩn danh. Dùng cho cả iOS và Android.

```json
{ "identityToken": "<Apple identity token>", "nonce": "<nonce gốc>", "fullName": "Nguyễn An" }
```

- `fullName` tùy chọn, tối đa 200. Apple chỉ đưa tên cho app ở lần cấp quyền đầu tiên, không đưa vào token. App gửi tên đó nếu có
  (iOS: `fullName` của `expo-apple-authentication`; Android: `name` nhận từ callback).
- Máy chủ chỉ dùng `fullName` khi **tạo** tài khoản. Tài khoản đã có thì bỏ qua, không ghi đè tên.
- `acceptedLegalVersion` bị bỏ. Máy chủ bỏ qua trường lạ nên app cũ gửi lên không lỗi.

### Xử lý của `login/*`

1. Kiểm token (R3). Tìm tài khoản theo quy tắc R2.
2. Có tài khoản → đăng nhập, `isNewAccount = false`.
3. Chưa có → tạo ngay trong một transaction, `isNewAccount = true`:
   - Tên: tên từ Google, hoặc `fullName` app gửi với Apple; bỏ dấu cách hai đầu, cắt còn 50 ký tự; rỗng → "Thành viên mới".
   - Điều khoản: `LegalConstants.CurrentVersion` và giờ máy chủ (UTC). Người dùng đồng ý bằng cách bấm tiếp tục ở màn đăng nhập, và
     hai link trên màn đó mở trang `Legal/*` của chính máy chủ, nên bản họ thấy luôn là bản hiện hành.
   - Hai yêu cầu cùng lúc cho một danh tính → chỉ một tài khoản (R5). Yêu cầu thua đăng nhập vào tài khoản đó với `isNewAccount = false`.

### Phản hồi 200

```json
{
  "accessToken": "…", "refreshToken": "…", "userId": "…",
  "fullName": "Nguyễn An", "email": "an@example.com",
  "isNewAccount": true, "roles": ["Customer"]
}
```

- `fullName`: tên hiển thị của tài khoản.
- `email`: chỉ trả khi tài khoản có email đã xác minh, còn lại rỗng. Email ẩn của Apple là địa chỉ chuyển tiếp.
- `isNewAccount`: `true` khi yêu cầu này vừa tạo tài khoản. App dựa vào đây để báo "tài khoản mới" (FR-010, US2.4).
- `requiresRegistration` và `legalVersion` bị bỏ.

## POST `/register/google`, POST `/register/apple` — xóa

→ 404. Không còn bước xác nhận.

## POST `/login/apple/callback` — mới

Ẩn danh, chỉ để Apple gọi trong luồng Android. Nhận `application/x-www-form-urlencoded`: `state`, `id_token`, `code`, `user`, `error`.

Luôn trả **302** về `AppleConfig:AppReturnUrl` (dự kiến `soquy://auth/apple`), tham số nằm sau dấu `#`:

| Kết quả | Tham số |
|---|---|
| Thành công | `state`, `id_token`, `name` (nếu Apple gửi) |
| Người dùng hủy | `state`, `error=canceled` |
| Lỗi khác hoặc thiếu dữ liệu | `state`, `error=failed` |

- Không đăng nhập, không lưu, không ghi token vào log. `code` không được chuyển tiếp.
- Địa chỉ trả về chỉ lấy từ cấu hình. App phải so `state` với giá trị mình tạo.

## POST `/refresh-token` — đổi hành vi

Hình dạng không đổi.

- Gửi lại token cũ khi token mới chưa được dùng để làm mới → 200 với cặp mới.
- 1013 chỉ thu hồi phiên của máy đó, không còn thu hồi mọi máy.

## POST `/logout` — đổi hành vi

Hình dạng không đổi. Ẩn danh, cần `refreshToken`. Thu hồi cả phiên của máy đó; access token của máy đó bị từ chối ngay.
Gọi lại hoặc token lạ → vẫn 200.

## Endpoint đã xóa

`register`, `login`, `register/google`, `register/apple`, `verify-email`, `resend-verification-email`, `verify-2fa-login`, `enable-2fa`,
`confirm-enable-2fa`, `forgot-password`, `forgot-password/verify`, `change-password` → 404. `GET /api/User` không còn trường `hasPassword`.

## Mã lỗi

| HTTP | Mã | Khi nào | App nên làm |
|---|---|---|---|
| 400 | 107 / 108 | Thiếu hoặc quá dài trường | Báo thử lại |
| 401 | 1002 `InvalidToken` | Token sai, hết hạn, sai ứng dụng, sai nonce | Ở lại màn đăng nhập, chọn lại |
| 401 | 1024 `AccountSuspended` | Tài khoản bị khóa | Báo bị khóa |
| 422 | 1007 `RegistrationFailed` | Không tạo được tài khoản | Báo thử lại |
| 401 | 1011, 1012, 1013, 1015 | Làm mới thất bại | Về màn đăng nhập |
| 503 | **1025** `ExternalProviderUnavailable` (mới) | Không lấy được khóa của Google / Apple | Thông báo và nút thử lại |

`login/*` không còn trả 3131 `LegalVersionOutdated`. Mã này vẫn dùng ở `PUT /api/User/legal-acceptance` (Business API), cho người đã có
tài khoản khi điều khoản đổi.

## Access token

Thêm claim `sid`. Auth và Business API từ chối (401) khi thiếu `sid` hoặc phiên đã bị thu hồi. Claim email rỗng khi tài khoản
không có email.

## Việc phía app

App và máy chủ phải phát hành cùng lúc.

- Xóa các màn đăng ký, quên mật khẩu, xác thực email, 2 lớp và phần đổi mật khẩu trong hồ sơ.
- Màn đăng nhập chỉ có hai nút Google và Apple và dòng đồng ý điều khoản có hai link (FR-006). Không có bước xác nhận.
- Gửi tên Apple lần đầu ở `login/apple`. Có `isNewAccount` thì báo tài khoản mới sau khi vào app.
- `register/*` bỏ khỏi danh sách endpoint công khai ở `lib/apiClient.ts`; `login/*`, `refresh-token`, `logout` vẫn ở đó.
- Apple trên Android mở bằng trình duyệt của máy qua `expo-linking` đang có, không thêm thư viện native.
- Giữ mã lời mời qua đăng nhập: làm cùng TV-01.
