# Quickstart: kiểm chứng TK-05

Hợp đồng: [account-deletion-api.md](./contracts/account-deletion-api.md), [auth-api-changes.md](./contracts/auth-api-changes.md), [web-page.md](./contracts/web-page.md) |
Dữ liệu: [data-model.md](./data-model.md)

## Chuẩn bị

1. Docker Desktop đang chạy; từ `backend/`: `docker compose up -d`. 001 đã xong, DB có bảng `Funds`.
2. Cấu hình của TK-01, xem [quickstart của 002](../002-dang-ky-dang-nhap/quickstart.md).
3. Các khóa mới ở [deletion-integration.md](./contracts/deletion-integration.md#4-cấu-hình-mới), đặt bằng user-secrets hoặc biến môi trường. Thiếu `ClientSecret` hoặc khóa Apple thì bước xác nhận danh
   tính trả 503 / 1025.
4. Trang web và Apple trên Android cần tên miền HTTPS; Apple không nhận `localhost`.
5. App là development build. Hai tài khoản Google thật, một tài khoản Apple thật.
6. Trước khi có TV-01, chưa có cách vào quỹ người khác: thêm dòng `FundMembers` bằng tay vào **DB phát triển**.

Để không phải chờ 14 ngày, trên DB phát triển, lùi cả hai mốc của yêu cầu về quá khứ:

```sql
UPDATE AccountDeletionRequests SET ScheduledDeletionAt = UTC_TIMESTAMP(), NextAttemptAt = UTC_TIMESTAMP() WHERE Id = '<mã yêu cầu>';
```

## Chạy

Từ `backend/SoQuyBackend`:

```powershell
dotnet build
dotnet test
dotnet run --project Presentation/SoQuy.Controller.Auth --launch-profile http       # chạy trước, tự áp migration
dotnet run --project Presentation/SoQuy.Controller.Business --launch-profile http   # có tác vụ nền
```

Kết quả mong đợi: build và toàn bộ test đều pass.

## Kịch bản

| # | Làm | Kết quả | Yêu cầu |
|---|---|---|---|
| 1 | Xem `preview` rồi thoát; xác nhận danh tính rồi thoát | Tài khoản, phiên và quỹ không đổi | US1.4 |
| 2 | Xác nhận danh tính bằng tài khoản Google **khác** | 422 / 3139 | FR-004 |
| 3 | Xác nhận bằng Google trên Android và **iOS**, với tài khoản đã từng đăng nhập | `canRevokeAutomatically = true`. Nếu iOS ra `false`, dừng và xem lại R3 | FR-018 |
| 4 | Thành viên thường, đăng nhập hai máy, gửi yêu cầu | 200, ngày xóa = +14 ngày; cả hai máy nhận 401 ngay; có email | US1.3, FR-006, FR-014 |
| 5 | Chủ quỹ nhiều người, bỏ sót một quỹ trong `transfers` | 409 / 3141, không đổi gì | FR-007 |
| 6 | Như 5, chọn đủ | Chủ quỹ đổi ngay, có nhật ký; người được chọn thấy thông báo, đóng rồi không hiện lại | US2.2, FR-008 |
| 7 | Chủ quỹ chỉ có mình, có thêm người chỉ được thêm bằng tên | `action = 2`; sau khi gửi yêu cầu quỹ **còn nguyên** | US2.3, FR-009 |
| 8 | Chọn người vừa gửi yêu cầu xóa tài khoản | 409 / 3141 | Edge case |
| 9 | Hai chủ quỹ chọn lẫn nhau, xác nhận cùng lúc | Một người 200, một người 409 / 3141; không quỹ nào có chủ đang chờ xóa mà vẫn còn người khác có tài khoản | SC-005 |
| 10 | Đăng nhập lại trong lúc chờ, rồi thoát | Không có token, `pendingDeletion` đúng ngày; ngày không đổi | US4.1, US4.3, FR-012 |
| 11 | Đăng nhập lại và giữ tài khoản | Có token; quỹ của mình còn; quỹ đã chuyển thì là thành viên; token ngắt quyền đã bị xóa | US4.2, FR-013 |
| 12 | Ghi lại `Balance`, thành viên, nhật ký của quỹ còn lại; lùi ngày, chờ tác vụ nền; so lại | Chỉ khác `AccountDeletedAt`, `UserId` của người xóa. Tên còn | US3, SC-004 |
| 13 | Sau 12, tìm email, `sub`, `UserId` trong mọi bảng; tìm thư mục ảnh | Không còn; yêu cầu `Completed` có `UserId` và `CleanupPayload` là `NULL` | SC-006, FR-015 |
| 14 | Sau 12, xem trang ứng dụng đã kết nối của Google và Apple | Không còn Sổ Quỹ | FR-018 |
| 15 | Đăng nhập lại sau khi xóa hẳn | `requiresRegistration = true`; đăng ký xong `userId` mới, không thấy quỹ cũ | Edge case |
| 16 | Chặn mạng tới Google / Apple, xóa hẳn, mở mạng lại | Dữ liệu đã xóa ngay; `DataDeleted`, tự xong sau khi có mạng | R5 |
| 17 | Tắt Business API ngay sau khi dữ liệu bị xóa, bật lại | Email, ngắt quyền, tệp được làm tiếp | R5 |
| 18 | Chạy hai bản Business API, một yêu cầu tới ngày | Chỉ một bản xử lý | R5 |
| 19 | Hủy đúng lúc tác vụ nền đang xóa | Hoặc giữ nguyên tài khoản, hoặc xóa trọn vẹn | R1 |
| 20 | A xin xóa, rồi B (chủ quỹ, chỉ có A là người khác) xin xóa, A hủy, B tới ngày | Quỹ còn, A là chủ quỹ, có thông báo | R6 |
| 21 | Mở trang web trên máy không có app, xóa tài khoản có quỹ | Như trong app | US5.1, FR-002 |
| 22 | Trên trang web, đăng nhập bằng tài khoản chưa từng dùng Sổ Quỹ | 422 / 3139, giống hệt khi mã sai | US5.2 |
| 23 | Gọi `DELETE /api/User` | Không còn | R10 |

Có test tự động cho phần rẽ nhánh của 1, 2, 5–8, 10, 11, 15, 16, 20, 22, 23, quyền ẩn danh và kiểm phiên. Kịch bản 9, 12, 13, 17–19 cần MySQL thật nên chạy tay; 3, 4, 14, 21 cần tài
khoản thật.

## Chưa kiểm được

- Link mời ngừng hoạt động trong lúc chờ: chờ TV-01.
- Số dư không đổi khi đã có giao dịch thật, và nhắc tiền đóng còn thiếu: chờ CHI-01, THU-02.
- SC-001, SC-002: đo khi có giao diện.
