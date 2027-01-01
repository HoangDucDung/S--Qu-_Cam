# Quickstart: kiểm chứng TK-01 (app)

Hợp đồng: [auth-client.md](./contracts/auth-client.md), [ui-screens.md](./contracts/ui-screens.md) | Dữ liệu: [data-model.md](./data-model.md)

## Chuẩn bị

1. `npm ci`.
2. Chạy hai API theo `backend/SoQuyBackend/specs/002-dang-ky-dang-nhap/quickstart.md`. Google web client ID ở `GoogleConfig:ClientIds` phải
   trùng `EXPO_PUBLIC_GOOGLE_CLIENT_ID`.
3. `.env`: bốn biến đang có, thêm `EXPO_PUBLIC_APPLE_SERVICES_ID` và `EXPO_PUBLIC_APPLE_REDIRECT_URL` cho Android.
4. Cài development build; Expo Go không đăng nhập được. Android phải build lại vì `allowBackup` đổi.
5. Apple trên Android cần Services ID và tên miền HTTPS trỏ tới Auth API; Apple không nhận `localhost`.

## Kiểm tự động

```bash
npx tsc --noEmit
npm test
npm run test:flows
```

Mong đợi: sạch và pass hết. Lệnh tìm mã cũ dưới đây phải không ra kết quả nào:

```bash
git grep -nE "requiresTwoFactor|hasPassword|forgot-password|verify-2fa|verify-email|requiresRegistration|register/|confirm-account|pendingSignUp" -- app components hooks lib store types testing
```

## Kịch bản

| # | Làm | Kết quả | Yêu cầu | Cách kiểm |
|---|---|---|---|---|
| 1 | Google mới | Vào thẳng danh sách quỹ trống, không qua màn nào khác; có khối "Đã tạo tài khoản mới bằng Google" | US1.1, US1.2, FR-010 | Test luồng + tay |
| 2 | Bấm "Điều khoản sử dụng", rồi "Chính sách quyền riêng tư" ở màn đăng nhập, đóng bảng (cả nút Back Android) | Mở đúng văn bản; đóng là về màn đăng nhập | US1.4, FR-006 | Test luồng |
| 3 | Người đã có tài khoản đăng nhập | Vào danh sách quỹ, không có khối tài khoản mới | US2.1 | Test luồng |
| 4 | Apple ẩn email, Apple có tên lần đầu, Apple không có tên | Có khối "tài khoản mới bằng Apple"; `login/apple` gửi `fullName` khi có; không có thì tên "Thành viên mới" | US2.4, FR-004, edge ẩn email | Test + iPhone |
| 5 | Bấm nút Google / Apple liên tục | Một lần gọi | Edge bấm nhiều lần | Test luồng |
| 6 | Mất mạng khi đăng nhập, có mạng, thử lại | Báo lỗi tại chỗ, bấm lại vào được | Edge mất mạng | Test luồng |
| 7 | Hủy ở bảng Google, Apple | Không có lỗi | Edge hủy | Test + tay |
| 8 | Đóng và mở lại app | Vào thẳng danh sách quỹ | US2.1 | Test luồng + tay |
| 9 | Access token hết hạn lúc mất mạng, rồi có mạng | **Không bị đăng xuất** | FR-011 | Test đơn vị + luồng |
| 10 | Refresh token bị thu hồi | Về đăng nhập, báo hết phiên một lần | FR-011 | Test đơn vị |
| 11 | Đăng nhập hai máy, đăng xuất máy A | A về đăng nhập; B vẫn dùng được | US4.1, FR-012 | Tay, hai máy |
| 12 | Apple cùng email đã xác minh với tài khoản Google | Vào thẳng tài khoản cũ | US2.3, FR-009 | Tay |
| 13 | Android: Apple thành công; hủy; đóng trình duyệt; app bị tắt giữa chừng | Lần lượt: vào app; về đăng nhập; bấm lại được; vẫn vào app | FR-001 | Tay, Android thật |
| 14 | Mở `soquy://auth/apple#state=sai&id_token=x` | Không gọi máy chủ, báo thử lại | Bảo mật | Test đơn vị |
| 15 | Đóng khối tài khoản mới; mở lại app | Khối biến mất và không hiện lại | FR-010 | Test luồng |
| 16 | 503 / 1025 | Nêu đúng tên Google hoặc Apple, cho thử lại | Edge sự cố | Test |
| 17 | So các màn với thiết kế ở 390×844, cỡ chữ hệ thống lớn, tiếng Anh | Không cắt dấu, không tràn chữ | — | Tay |

Đo SC-002 ở kịch bản 1: từ màn đăng nhập tới danh sách quỹ dưới 1 phút.

## Chưa kiểm được

- US3, FR-014, FR-015, SC-003: chờ Q-01 và TV-01.
- "Thấy đủ quỹ" (US2.2, SC-004): chưa có API quỹ, chỉ kiểm được cùng tài khoản.
- SC-001: cần người dùng thử.
