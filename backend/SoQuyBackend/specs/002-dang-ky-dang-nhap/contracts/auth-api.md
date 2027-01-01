# Contract: Auth API

Gốc: `/api/Auth` (cổng 5362). Lỗi luôn có dạng `{ "errorcode": number, "message": string }`.

## POST `/login/google` — đổi hành vi

Ẩn danh. Không bao giờ tạo tài khoản.

```json
{ "token": "<Google ID token>" }
```

`acceptedLegalVersion` bị bỏ. Máy chủ bỏ qua trường lạ nên app cũ gửi lên không lỗi.

## POST `/login/apple` — đổi hành vi

Ẩn danh. Dùng cho cả iOS và Android.

```json
{ "identityToken": "<Apple identity token>", "nonce": "<nonce gốc>" }
```

`fullName` và `acceptedLegalVersion` bị bỏ. App tự giữ tên Apple trả về ở lần đầu để điền vào bước xác nhận.

### Phản hồi 200 của `login/*`

Đã có tài khoản:

```json
{
  "accessToken": "…", "refreshToken": "…", "userId": "…",
  "fullName": "Nguyễn An", "email": "an@example.com",
  "requiresRegistration": false, "roles": ["Customer"]
}
```

Chưa có tài khoản: `accessToken` và `refreshToken` rỗng, chưa có gì được lưu.

```json
{
  "accessToken": "", "refreshToken": "", "userId": "00000000-0000-0000-0000-000000000000",
  "fullName": "Nguyễn An", "email": "an@example.com",
  "requiresRegistration": true, "legalVersion": "2027-01-01", "roles": []
}
```

- `fullName`: tên từ Google, rỗng nếu không có. Với Apple luôn rỗng.
- `email`: chỉ trả khi đã xác minh, còn lại rỗng. Email ẩn của Apple là địa chỉ chuyển tiếp.
- App dựa vào `requiresRegistration` để báo "sắp tạo tài khoản mới" (FR-010).
- `legalVersion`: phiên bản điều khoản hiện hành, app gửi lại nguyên giá trị này ở `register/*`. Chỉ có khi
  `requiresRegistration`, còn lại rỗng. Nhờ vậy app cài sẵn phiên bản cũ vẫn đăng ký được sau khi điều khoản đổi.

## POST `/register/google`, POST `/register/apple` — mới

Ẩn danh. Gọi khi người dùng bấm tiếp tục ở bước xác nhận.

```json
{ "token": "<Google ID token>", "fullName": "Nguyễn An", "acceptedLegalVersion": "2027-01-01" }
```

```json
{ "identityToken": "…", "nonce": "…", "fullName": "Nguyễn An", "acceptedLegalVersion": "2027-01-01" }
```

| Trường | Quy tắc |
|---|---|
| `token` / `identityToken` | Bắt buộc, tối đa 4096. Được kiểm lại từ đầu |
| `nonce` | Tối đa 128. Bắt buộc khi token có nonce |
| `fullName` | Bắt buộc, 1–50 ký tự, chỉ dấu cách là trống |
| `acceptedLegalVersion` | Bắt buộc, tối đa 20, đúng phiên bản hiện hành |

Phản hồi 200: như "Đã có tài khoản". Gọi lặp lại trả về **cùng `userId`**, không ghi đè tên hay thời điểm đồng ý.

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

`register`, `login`, `verify-email`, `resend-verification-email`, `verify-2fa-login`, `enable-2fa`, `confirm-enable-2fa`,
`forgot-password`, `forgot-password/verify`, `change-password` → 404. `GET /api/User` không còn trường `hasPassword`.

## Mã lỗi

| HTTP | Mã | Khi nào | App nên làm |
|---|---|---|---|
| 400 | 107 / 108 | Thiếu hoặc quá dài trường | Chỉ rõ ô còn thiếu |
| 401 | 1002 `InvalidToken` | Token sai, hết hạn, sai ứng dụng, sai nonce | Về màn đăng nhập, chọn lại |
| 401 | 1024 `AccountSuspended` | Tài khoản bị khóa | Báo bị khóa |
| 401 | 1011, 1012, 1013, 1015 | Làm mới thất bại | Về màn đăng nhập |
| 409 | 3131 `LegalVersionOutdated` | Điều khoản đã đổi | Gọi lại `login/*` để lấy `legalVersion` mới, bỏ tích, hỏi đồng ý lại |
| 503 | **1025** `ExternalProviderUnavailable` (mới) | Không lấy được khóa của Google / Apple | Thông báo và nút thử lại |

## Access token

Thêm claim `sid`. Auth và Business API từ chối (401) khi thiếu `sid` hoặc phiên đã bị thu hồi. Claim email rỗng khi tài khoản
không có email.

## Việc phía app

App và máy chủ phải phát hành cùng lúc.

- Xóa các màn đăng ký, quên mật khẩu, xác thực email, 2 lớp và phần đổi mật khẩu trong hồ sơ.
- Màn đăng nhập chỉ có hai nút Google và Apple; thêm bước xác nhận tên và điều khoản.
- Thêm `/auth/register/google` và `/auth/register/apple` vào danh sách endpoint công khai ở `lib/apiClient.ts`; thiếu bước này, lỗi
  401 sẽ kích hoạt làm mới token.
- Apple trên Android mở bằng trình duyệt của máy qua `expo-linking` đang có, không thêm thư viện native.
- Giữ mã lời mời qua đăng nhập: làm cùng TV-01.
