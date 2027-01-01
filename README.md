# Sổ Quỹ

Ứng dụng sổ thu chi: app mobile (React Native + Expo) và backend (ASP.NET Core, MySQL).

Cách chạy: xem [CLAUDE.md](CLAUDE.md#chạy-dự-án).

## Cần điền trước khi dùng đủ tính năng

| Việc | Ở đâu | Chưa điền thì sao |
|---|---|---|
| Hộp thư gửi mã OTP | `backend/SoQuyBackend/Config/Email.json` | Development: mã in ra log Auth API, dòng `[DEV EMAIL]` |
| Google Sign-In | `mobile/.env`, `backend/SoQuyBackend/Config/Google.json` | Nút Google báo chưa cấu hình |
| Sign in with Apple | `backend/SoQuyBackend/Config/Apple.json` + Apple Developer | Không đăng nhập Apple được |
| EAS (build iOS) | `EAS_PROJECT_ID` — chạy `eas init` trong `mobile/` | Không build được trên EAS |
| Điều khoản, chính sách dữ liệu | `backend/SoQuyBackend/Core/Project.SoQuy.Application/Legal/Documents/*.html` | Đang là bản nháp |
| Tên miền, email hỗ trợ | tìm `soquy.example` trong dự án | Đang là giá trị giữ chỗ |
| Icon, màn khởi động, hình minh hoạ | `mobile/assets/`, `mobile/android/app/src/main/res/` | Đang dùng hình của dự án gốc |
