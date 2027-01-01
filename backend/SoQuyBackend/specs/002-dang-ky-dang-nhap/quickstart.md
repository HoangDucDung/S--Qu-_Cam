# Quickstart: kiểm chứng TK-01

Hợp đồng: [auth-api.md](./contracts/auth-api.md) | Dữ liệu: [data-model.md](./data-model.md)

## Chuẩn bị

1. Docker Desktop đang chạy; từ `backend/`: `docker compose up -d`.
2. Chạy câu SQL kiểm email trùng ở [data-model.md](./data-model.md#migration-addloginsessions). Phải không có dòng nào.
3. Điền bằng user-secrets hoặc biến môi trường:
   - `GoogleConfig__ClientIds__0` = web client ID đúng bằng giá trị app đang dùng.
   - `AppleConfig__ClientIds__0` = bundle ID iOS, `AppleConfig__ClientIds__1` = Services ID.
4. Apple trên Android: cần tên miền HTTPS trỏ tới Auth API và khai báo `…/api/Auth/login/apple/callback` ở trang Apple Developer.
5. App phải là development build. Expo Go không đăng nhập Google / Apple với máy chủ này được.

## Chạy

Từ `backend/SoQuyBackend`:

```powershell
dotnet build
dotnet test
dotnet run --project Presentation/SoQuy.Controller.Auth --launch-profile http       # chạy trước, tự áp migration
dotnet run --project Presentation/SoQuy.Controller.Business --launch-profile http
```

Kết quả mong đợi: build và toàn bộ test đều pass.

## Kịch bản

| # | Làm | Kết quả | Yêu cầu |
|---|---|---|---|
| 1 | `login/google` bằng tài khoản mới | 200, `requiresRegistration = true`, không có token, `AspNetUsers` không thêm dòng | US1.1, US1.4, FR-010 |
| 2 | `register/google` thiếu tên, tên toàn dấu cách, thiếu phiên bản | 400 / 107, không tạo tài khoản | US1.3 |
| 3 | `register/google` với phiên bản cũ | 409 / 3131 | FR-007 |
| 4 | `register/google` hợp lệ | 200 có token; DB có phiên bản và thời điểm đồng ý; `AvatarUrl` trống | US1.2, FR-007, FR-008 |
| 5 | Gửi 5 yêu cầu `register/google` giống nhau cùng lúc | Cùng một `userId`, DB có một tài khoản | Edge: bấm nhiều lần |
| 6 | Đăng nhập Apple có cùng email đã xác minh | Cùng `userId`, `AspNetUserLogins` có hai dòng | FR-009, US2.3 |
| 7 | Đăng nhập Apple ẩn email | `requiresRegistration = true`; đăng ký xong có tài khoản riêng | US2.4 |
| 8 | Dùng ID token Google cấp cho client ID khác | 401 / 1002 | Bảo mật (H4) |
| 9 | Đăng nhập hai máy, đăng xuất máy A | Access token của A → 401 ngay; B vẫn 200 | US4.1, FR-012, FR-013 |
| 10 | Làm mới, bỏ phản hồi, gửi lại token cũ | 200, cặp mới | FR-011 |
| 11 | Làm mới hai lần rồi gửi lại token đầu tiên | 401 / 1013; máy khác không bị ảnh hưởng | FR-012 |
| 12 | Chặn mạng tới máy chủ khóa của Google, khởi động lại API, đăng nhập | 503 / 1025 | Edge: sự cố |
| 13 | Apple trên Android: thành công và hủy | Về app, đăng nhập được; hủy thì không hiện lỗi | FR-001 |
| 14 | Gọi `login`, `register`, `forgot-password` | 404 | FR-003 |
| 15 | Gọi API người dùng không có token | 401 | FR-016 |

Kịch bản 1, 2, 3, 6, 7, 8, 10, 11, 12 và quyền ẩn danh có test tự động. Kịch bản 5 và 9 cần MySQL thật nên chạy tay; 4 và 13
cần tài khoản thật. Không còn cách đăng nhập nào khác, nên mọi kịch bản chạy tay đều cần cấu hình Google hoặc Apple.

## Chưa kiểm được

- US3 (link mời): chờ Q-01 và TV-01, xem [invitation-preview.md](./contracts/invitation-preview.md).
- Phần "thấy đủ quỹ" của US2: hiện chỉ kiểm được cùng `userId`.
