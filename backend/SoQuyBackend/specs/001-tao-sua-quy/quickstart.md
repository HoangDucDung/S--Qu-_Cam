# Quickstart: kiểm chứng Q-01

Hợp đồng: [funds-api.md](./contracts/funds-api.md) | Dữ liệu: [data-model.md](./data-model.md)

## Chuẩn bị

1. Docker Desktop đang chạy; từ `backend/`: `docker compose up -d`.
2. Google hoặc Apple đã cấu hình như [quickstart của TK-01](../002-dang-ky-dang-nhap/quickstart.md); không có cách đăng nhập nào khác.
3. Hai tài khoản **A** và **B**, lấy access token của mỗi người từ app bản development.
4. Một ảnh JPEG dưới 5 MB, một ảnh từ 6 tới 10 MB, một ảnh trên 10 MB, một tệp PDF đổi đuôi thành `.jpg`.

## Chạy

Từ `backend/SoQuyBackend`:

```powershell
dotnet build
dotnet test
dotnet run --project Presentation/SoQuy.Controller.Auth --launch-profile http       # chạy trước, tự áp migration AddFunds
dotnet run --project Presentation/SoQuy.Controller.Business --launch-profile http
```

Kết quả mong đợi: build và toàn bộ test đều pass. `SHOW CREATE TABLE` của ba bảng mới khớp [data-model.md](./data-model.md).

Gọi thử:

```powershell
$h = @{ Authorization = "Bearer $tokenA" }
$body = @{ requestId = [guid]::NewGuid(); name = 'Đà Lạt tháng 3'; type = 1 } | ConvertTo-Json
Invoke-RestMethod http://localhost:5377/api/Funds -Method Post -Headers $h -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($body))
```

## Kịch bản

| # | Làm | Kết quả | Yêu cầu |
|---|---|---|---|
| 1 | A tạo quỹ chỉ có tên và loại | 201, `balance = 0`, `isOwner`, `requiresApproval = true`, `imageUrl = null`; có trong danh sách của A | US1.1, US1.2, US2.1 |
| 2 | Tạo với tên trống, toàn dấu cách | 400 / 107, không có quỹ mới | US1.3 |
| 3 | Tên 60 rồi 61 ký tự; mô tả 300 rồi 301; tên loại 30 rồi 31 | Đạt, rồi 400 / 108 | FR-002, FR-008 |
| 4 | Loại 5 kèm "Quỹ từ thiện"; loại 5 để trống; loại 1 kèm tên loại | Lưu tên loại; `null`; `null` | US2.3, FR-008 |
| 5 | Loại 0, 6 hoặc không gửi loại | 400 / 110 hoặc 107 | FR-007 |
| 6 | Tạo hai quỹ trùng tên, khác `requestId` | Hai quỹ | FR-006 |
| 7 | Gửi 5 yêu cầu tạo giống hệt nhau **cùng lúc** | Một 201, bốn 200, cùng `id`; DB có một quỹ, một thành viên, một dòng nhật ký | Edge: bấm nhiều lần |
| 8 | B dùng lại `requestId` của A | 409 / 3137, không lộ quỹ của A | R3 |
| 9 | A đổi tên và quy tắc trong một lần lưu | 200; một dòng nhật ký có đúng hai trường, giá trị cũ và mới | US3.1, FR-016 |
| 10 | Lưu lại mà không đổi gì | 200, không có dòng nhật ký mới | R6 |
| 11 | Quỹ chưa có giao dịch: đổi loại, `requiresApproval` đang là `false` | 200, quy tắc vẫn `false` | US2.6, US3.2 |
| 12 | Đặt `FirstTransactionAt` (SQL bên dưới), đổi loại; đổi tên loại; rồi chỉ đổi tên, quy tắc | 409 / 3134 hai lần, không lưu gì; lần cuối 200. `isTypeLocked = true` | US3.3, FR-014, FR-015 |
| 13 | Ảnh dưới 5 MB, ảnh 6–10 MB | 200, `imageUrl` mở được, ảnh cũ mất khỏi đĩa | FR-001, R5 |
| 14 | Ảnh trên 10 MB, PDF đổi đuôi, không gửi tệp | 422 / 3007, 3006, 3011; ảnh và thông tin cũ giữ nguyên | Edge: ảnh sai |
| 15 | B (không phải thành viên) gọi cả bốn thao tác trên quỹ của A | 404 / 3132 | FR-013 |
| 16 | B là thành viên (SQL bên dưới): xem; sửa, đổi ảnh, xóa | Xem được, `isOwner = false`; còn lại 403 / 3133 | US3.1, US3.4 |
| 17 | A xóa quỹ trống; xóa quỹ chỉ có thành viên thêm bằng tên | 204, mất khỏi danh sách, xem lại → 404 | US4.1, edge thành viên bằng tên |
| 18 | A xóa quỹ ở kịch bản 12; quỹ ở kịch bản 16 | 409 / 3135; 409 / 3136. `deleteBlockReason` là 1 và 2 | US4.2, FR-018 |
| 19 | Khóa dòng quỹ ở phiên SQL, A bấm xóa, phiên SQL thêm thành viên rồi commit | Yêu cầu của A chờ, rồi trả 409 / 3136 | Edge: chạy song song |
| 20 | Như 19, phiên SQL đặt `FirstTransactionAt`, A đổi loại | 409 / 3134 | Edge: chạy song song |
| 21 | A xóa tài khoản khi chỉ có quỹ một mình; khi có quỹ mà B là thành viên | Quỹ và ảnh mất theo; 409 / 3138, không mất gì | R7 |
| 22 | B xóa tài khoản khi là thành viên quỹ của A (quỹ chưa có giao dịch); rồi A xóa quỹ đó | Dòng thành viên còn tên, `UserId` trống, `AccountDeletedAt` có giá trị; ảnh quỹ còn nguyên. A xóa quỹ → 204 | R7, TK-05, FR-017 |
| 23 | Gọi không có token | 401 | FR-001 |

Kịch bản 1–6, 8–18, 21, 22 có test tự động với mock; phần quyền ẩn danh đã có test quét. Kịch bản 7, 19, 20 cần MySQL thật nên chạy tay.
Chạy tay thêm 13, 21 và 22 vì mock không kiểm được khóa ngoại và tệp thật.

### SQL giả lập, chỉ trên DB máy phát triển

Chưa có tính năng ghi giao dịch và mời thành viên, nên 12, 16, 19, 20 phải đặt dữ liệu bằng tay. Các câu này **sửa dữ liệu**: hỏi trước
khi chạy, và chỉ dùng trên quỹ thử.

```sql
-- Giả lập đã có giao dịch
UPDATE `Funds` SET `FirstTransactionAt` = UTC_TIMESTAMP(6) WHERE `Id` = '<fundId>';

-- Giả lập B đã tham gia (bỏ UserId thành NULL để thử thành viên chỉ có tên)
INSERT INTO `FundMembers` (`Id`, `FundId`, `UserId`, `DisplayName`, `CreatedAt`, `IsDeleted`)
VALUES (UUID(), '<fundId>', '<userIdB>', 'Trần Bình', UTC_TIMESTAMP(6), 0);

-- Giả lập chạy song song: mở transaction, giữ khóa, gọi API, rồi mới ghi và COMMIT
START TRANSACTION;
SELECT `Id` FROM `Funds` WHERE `Id` = '<fundId>' FOR UPDATE;
```

Kiểm SC-005 bất cứ lúc nào; câu này phải không có dòng nào:

```sql
SELECT `Id` FROM `Funds` WHERE `IsDeleted` = 1 AND `FirstTransactionAt` IS NOT NULL;
```

## Chưa kiểm được

- US2.4, US2.5, US2.8 và FR-021 – FR-024, FR-030, FR-031: chờ CHI-01, THU, MB-04, CHI-04.
- FR-034: tổng thu, tổng chi khác 0 và giao dịch gần nhất chờ CHI-01, THU, SO-01.
- Link mời cũ không dùng được sau khi xóa (US4.1): chờ TV-01.
- Điều hướng, màu nền, biểu tượng, lựa chọn sẵn: kiểm ở app.
