# Contract: App ↔ Auth API

Nguồn chuẩn: `backend/SoQuyBackend/specs/002-dang-ky-dang-nhap/contracts/auth-api.md`. Tệp này chỉ ghi cách app dùng và phần xin backend
thêm.

## Lời gọi

| Hàm (`lib/api/auths/auth.ts`) | Endpoint | Gửi | Lưu token |
|---|---|---|---|
| `loginWithGoogle` | POST `/auth/login/google` | `token` | Chỉ khi `requiresRegistration = false` |
| `loginWithApple` | POST `/auth/login/apple` | `identityToken`, `nonce` | Như trên |
| `registerWithGoogle` | POST `/auth/register/google` | `token`, `fullName`, `acceptedLegalVersion` | Có |
| `registerWithApple` | POST `/auth/register/apple` | `identityToken`, `nonce`, `fullName`, `acceptedLegalVersion` | Có |
| `logout` | POST `/auth/logout` | `refreshToken` | Xóa, kể cả khi lỗi |

- `fullName` gửi bản đã bỏ dấu cách hai đầu.
- Không gửi `acceptedLegalVersion` hay tên ở `login/*`. `acceptedLegalVersion` của `register/*` là `legalVersion` nhận từ `login/*`.
- Cả năm đường dẫn và `/auth/refresh-token` nằm trong `PUBLIC_AUTH_ENDPOINTS`.
- Không ghi token, nonce hoặc nội dung body vào log.

## Xử lý lỗi

| Lỗi | Màn đăng nhập | Màn xác nhận |
|---|---|---|
| Người dùng hủy | Không hiện gì | — |
| Mất mạng | "Chưa đăng nhập được" và "Kiểm tra mạng rồi thử lại." | "Chưa tạo được tài khoản" và câu như bên trái; nút đổi thành "Thử lại", **giữ nguyên** tên và dấu đồng ý |
| 503 / 1025 | "{Google/Apple} đang gặp sự cố. Hãy thử lại sau ít phút." | Như bên trái, giữ dữ liệu, cho thử lại |
| 401 / 1002 | "Không xác nhận được tài khoản {Google/Apple}. Hãy thử lại." | Về màn đăng nhập: "Phiên xác nhận đã hết hạn. Hãy chọn lại cách đăng nhập." |
| 401 / 1024 | Câu tài khoản bị khóa đang có | Về màn đăng nhập với câu đó |
| 409 / 3131 | — | Gọi lại `login/*` với cùng token để lấy `legalVersion` mới, bỏ dấu đồng ý: "Điều khoản vừa được cập nhật. Hãy đọc và đồng ý lại." |
| 400 / 107, 108 | `resolveErrorMessage` | Câu máy chủ gửi, hiện ở khối lỗi |
| Khác | `resolveErrorMessage` | `resolveErrorMessage` |
| Chưa cấu hình client ID, Expo Go | Nói rõ lý do, không nhắc email hay mật khẩu | — |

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
| `state` khớp, có `id_token` | Gọi `login/apple` với nonce gốc; giữ `name` cho bước xác nhận |
| `state` khớp, `error=canceled` | Về màn đăng nhập, không báo lỗi |
| `state` khớp, `error=failed` | Về màn đăng nhập, báo lỗi Apple |
| `state` sai, thiếu hoặc quá 10 phút | Về màn đăng nhập, báo thử lại. **Không** gọi máy chủ |

## Xin backend thêm

App chạy được khi chưa có.

- **GET `/api/User`** thêm `loginProviders: ["Google", "Apple"]` để hiện nhãn ở màn Cá nhân. Không gấp.
