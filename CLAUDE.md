# CLAUDE.md — Sổ Quỹ (monorepo)

Bản đồ tổng thể. Quy ước chi tiết nằm ở CLAUDE.md và `.claude/rules/` của từng phần — **làm ở phần nào thì theo quy ước phần đó**.

## App

**Sổ Quỹ** — sổ thu chi. Hiện mới có base: đăng ký / đăng nhập, hồ sơ, khung app. Chưa có nghiệp vụ thu chi.

| Thư mục | Nội dung | Hướng dẫn |
|---|---|---|
| `mobile/` | React Native 0.88 + Expo SDK 58, TypeScript strict, Expo Router, TanStack Query, Zustand | `mobile/CLAUDE.md` |
| `backend/SoQuyBackend/` | C# ASP.NET Core (.NET 10), 2 service: Auth (5362) + Business (5377); EF Core 10 + MySQL 8.4 | `backend/SoQuyBackend/CLAUDE.md` |
| `backend/docker-compose.yml` | MySQL cho máy phát triển (cổng máy 3307), mật khẩu ở `backend/.env` | — |

Đổi API → sửa **cả hai phía**: backend (DTO, controller, test) và mobile (`lib/api`, `types`, `testing/flow/fakeBackend.ts`, test).

## Chạy dự án

```powershell
# 1. Cơ sở dữ liệu — mở Docker Desktop trước, rồi từ backend/:
docker compose up -d            # container soquy-mysql, cổng 3307

# 2. Backend (từ backend/SoQuyBackend) — chạy Auth trước: Auth tự áp migration khi khởi động
dotnet run --project Presentation/SoQuy.Controller.Auth --launch-profile http       # cổng 5362
dotnet run --project Presentation/SoQuy.Controller.Business --launch-profile http   # cổng 5377
dotnet test

# 3. Mobile (từ mobile/)
npm run start:go                # Expo Go; development build: npm run start:device
npm test
npx tsc --noEmit
```

## Quy tắc chung

- Phản hồi, tài liệu, comment, chuỗi hiển thị: **tiếng Việt** có dấu; tên biến / hàm / type / file: tiếng Anh.
- Không commit khi chưa được yêu cầu. Không commit `backend/.env`, `mobile/.env`, `Config-prod/`.
- Không format hàng loạt; giữ nguyên kiểu xuống dòng (CRLF / LF) và BOM của file đang sửa.
- Mobile: KHÔNG chạy `npx expo prebuild` (xoá & tạo lại `android/`); hỏi trước khi thêm thư viện native.
- Backend: hỏi trước khi chạy `dotnet ef database update` hay sửa dữ liệu trong DB.
- Trước khi báo xong: mobile `npx tsc --noEmit` + test liên quan; backend `dotnet test`.
