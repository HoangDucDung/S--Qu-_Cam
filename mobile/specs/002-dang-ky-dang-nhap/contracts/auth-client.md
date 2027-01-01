# Contract: App ↔ Auth API

Nguồn chuẩn: `backend/SoQuyBackend/specs/002-dang-ky-dang-nhap/contracts/auth-api.md`. Tệp này chỉ ghi cách app dùng và phần xin backend
thêm.

## Lời gọi

| Hàm (`lib/api/auths/auth.ts`) | Endpoint | Gửi | Lưu token |
|---|---|---|---|
| `loginWithGoogle` | POST `/auth/login/google` | `token` | Có |
| `loginWithApple` | POST `/auth/login/apple` | `identityToken`, `nonce`, `fullName` nếu có | Có |
| `logout` | POST `/auth/logout` | `refreshToken` | Xóa, kể cả khi lỗi |

**Cập nhật 2027-01-01 (lần 2)**: không còn bước xác nhận. `login/*` tạo tài khoản khi chưa có và luôn trả token; `registerWithGoogle`,
`registerWithApple` bị xóa.

- `fullName` của Apple: tên Apple đưa cho app ở lần cấp quyền đầu (iOS: `fullName` của `expo-apple-authentication`, ghép tên và họ;
  Android: `name` nhận từ callback). Không có thì không gửi. Máy chủ tự đặt "Thành viên mới" khi thiếu.
- `fullName` gửi lên tối đa 200 ký tự (app tự cắt); dài hơn thì máy chủ trả 400 / 108 và không đăng nhập được.
- Phản hồi có thể có `fullName`, `email`, `roles` là `null` → app đổi thành rỗng.
- Không gửi `acceptedLegalVersion`. Máy chủ ghi phiên bản hiện hành, vì hai link ở màn đăng nhập mở trang của chính máy chủ.
- `isNewAccount = true` trong phản hồi → báo tài khoản mới sau khi vào app (FR-010, US2.4), xem `ui-screens.md`.
- `login/google`, `login/apple`, `logout`, `refresh-token` nằm trong `PUBLIC_AUTH_ENDPOINTS`.
- Không ghi token, nonce hoặc nội dung body vào log.

## Xử lý lỗi

Mọi lỗi hiện ở màn đăng nhập.

| Lỗi | Màn đăng nhập |
|---|---|
| Người dùng hủy | Không hiện gì |
| Mất mạng | "Chưa đăng nhập được" và "Kiểm tra mạng rồi thử lại." |
| 503 / 1025 | "{Google/Apple} đang gặp sự cố. Hãy thử lại sau ít phút." |
| 401 / 1002 | "Không xác nhận được tài khoản {Google/Apple}. Hãy thử lại." |
| 401 / 1024 | Câu tài khoản bị khóa đang có |
| 422 / 1007, 400 / 107, 108, khác | `resolveErrorMessage` |
| Chưa cấu hình client ID, Expo Go | Nói rõ lý do, không nhắc email hay mật khẩu |

## Apple trên Android

Địa chỉ mở: `https://appleid.apple.com/auth/authorize`

| Tham số | Giá trị |
|---|---|
| `client_id` | `EXPO_PUBLIC_APPLE_SERVICES_ID` |
| `redirect_uri` | `EXPO_PUBLIC_APPLE_REDIRECT_URL`, trùng từng ký tự với địa chỉ đã đăng ký ở Apple |
| `response_type` | `code id_token` |
| `response_mode` | `form_post` |
| `scope` | `name email`, dấu cách mã hóa thành `%20` (không dùng `+`) |
| `state` | Ngẫu nhiên, tối đa 128 ký tự |
| `nonce` | SHA-256 hex chữ thường của nonce gốc |

Nhận về `soquy://auth/apple#…`:

| Nhận được | App làm |
|---|---|
| `state` khớp, có `id_token` | Gọi `login/apple` với nonce gốc, gửi `name` làm `fullName` nếu có |
| `state` khớp, `error=canceled` | Về màn đăng nhập, không báo lỗi |
| `state` khớp, `error=failed` | Về màn đăng nhập, báo lỗi Apple |
| `state` sai, thiếu hoặc quá 10 phút | Về màn đăng nhập, báo thử lại. **Không** gọi máy chủ |

## Xin backend thêm

App chạy được khi chưa có.

- **GET `/api/User`** thêm `loginProviders: ["Google", "Apple"]` để hiện nhãn ở màn Cá nhân. Không gấp.
