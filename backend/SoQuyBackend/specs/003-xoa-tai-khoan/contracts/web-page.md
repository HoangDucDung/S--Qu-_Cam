# Contract: Trang web yêu cầu xóa tài khoản

Business API phục vụ. Đường dẫn này điền vào Google Play Console và chính sách quyền riêng tư, nên **không được đổi** sau khi phát hành.

| Method | Đường dẫn | Trả về |
|---|---|---|
| GET | `/account-deletion?lang=vi\|en` | `text/html`. Ngôn ngữ khác hoặc thiếu → `vi` |
| GET | `/account-deletion/app.js` | `text/javascript`, mã của trang |

Ẩn danh, không cần cài ứng dụng. Dữ liệu qua các endpoint `AccountDeletionWeb` ở [account-deletion-api.md](./account-deletion-api.md).

## Các bước trên trang

1. **Mở đầu**: tên "Sổ Quỹ", tên nhà phát triển như trên Google Play, trang này dùng để làm gì, thông tin nào mất và còn, mất 14 ngày, cách hủy. Hai nút Google và Apple.
   Đọc được phần này mà không cần đăng nhập.
2. **Xử lý quỹ**: như trong ứng dụng, chọn chủ quỹ mới cho từng quỹ, đồng ý riêng cho từng quỹ bị xóa. Nhắc số dư.
3. **Ngắt thêm nhà cung cấp còn lại** (nếu nối cả hai): có thể bỏ qua.
4. **Xác nhận cuối**, rồi trang kết quả: ngày xóa hẳn, có email hay không, cách hủy, cách tự ngắt quyền nếu cần.

Đã có yêu cầu đang chờ → bỏ bước 2–4, hiện ngày xóa và cách hủy. Hủy chỉ làm trong ứng dụng.

Không xác nhận được danh tính → một thông báo chung cho mọi lý do, không nói tài khoản có tồn tại hay không (US5.2).

## Đăng nhập trên trang

| | Google | Apple |
|---|---|---|
| Thư viện | Google Identity Services, `initCodeClient`, `ux_mode: popup` | Sign in with Apple JS, `usePopup: true` |
| Xin quyền | `openid email profile` | `name email`, `response_type: code id_token` |
| Gửi máy chủ | `code` | `code` và nonce gốc |
| `redirect_uri` khi đổi mã | `GoogleConfig:WebOrigin` (origin, không có đường dẫn) | `AppleConfig:WebRedirectUri` (địa chỉ trang) |
| Khai báo bên ngoài | Authorized JavaScript origins của web client | Domain và Return URL của Services ID |

## Bảo mật

- `verificationToken` chỉ nằm trong bộ nhớ của trang và trong body; không lên URL, cookie, `localStorage` hoặc log.
- Header: CSP (`default-src 'self'`, thêm đúng các nguồn của Google và Apple; không `unsafe-inline` cho script), `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`,
  `Cache-Control: no-store`. Popup của Google cần `Cross-Origin-Opener-Policy: same-origin-allow-popups`.
- Trang chỉ chứa client ID (công khai), không có khóa bí mật. Dữ liệu người dùng chèn bằng `textContent`.
- Chỉ chạy trên HTTPS. Tên miền phải trùng với cấu hình Google và Apple.

## Điều kiện để dùng được

Người dùng được bằng bàn phím và trình đọc màn hình, xem được trên điện thoại. Giao diện và chữ do người thiết kế duyệt trước khi phát hành.
