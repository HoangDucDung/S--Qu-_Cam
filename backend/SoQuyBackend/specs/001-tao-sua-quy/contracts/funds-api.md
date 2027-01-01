# Contract: Funds API

Gốc: `/api/Funds`, Business API (cổng 5377). Mọi endpoint đòi đăng nhập. Lỗi luôn có dạng `{ "errorcode": number, "message": string }`.

Người dùng hiện tại lấy từ token. Không endpoint nào nhận mã người dùng, chủ quỹ, số dư hoặc hạng mục chi.

| Method | Đường dẫn | Ai gọi được | Việc |
|---|---|---|---|
| POST | `/` | Người đã đăng nhập | Tạo quỹ |
| GET | `/` | Người đã đăng nhập | Các quỹ tôi đang tham gia |
| GET | `/{fundId}` | Thành viên | Chi tiết một quỹ |
| PUT | `/{fundId}` | Chủ quỹ | Sửa tên, loại, mô tả, quy tắc |
| PUT | `/{fundId}/image` | Chủ quỹ | Đặt hoặc thay ảnh |
| DELETE | `/{fundId}/image` | Chủ quỹ | Gỡ ảnh |
| DELETE | `/{fundId}` | Chủ quỹ | Xóa quỹ tạo nhầm |

## Kiểu dùng chung

`type`: 1 Du lịch, 2 Câu lạc bộ, 3 Gia đình, 4 Lớp, 5 Khác.

### `FundDetailDto`

```json
{
  "id": "6f0c…", "name": "Đà Lạt tháng 3", "type": 1, "customTypeName": null,
  "description": "Chuyến đi 3 ngày", "imageUrl": "/media/funds/6f0c…/1b7e….jpg",
  "requiresApproval": true, "balance": 0, "totalIncome": 0, "totalExpense": 0,
  "memberCount": 1, "ownerName": "Nguyễn An", "isOwner": true,
  "isTypeLocked": false, "deleteBlockReason": 0,
  "createdAt": "2027-01-01T08:30:00Z"
}
```

- `customTypeName`: chỉ có khi `type = 5` và người dùng đã đặt tên. `null` → app hiển thị "Khác".
- `imageUrl`: đường dẫn tương đối, `null` → app dùng biểu tượng của loại. Màu nền luôn theo `type`, kể cả khi có ảnh.
- `ownerName`: chủ quỹ, cũng là người giữ tiền.
- `balance`: số nguyên, đơn vị đồng.
- `totalIncome`, `totalExpense`: tổng thu, tổng chi đã có hiệu lực, đơn vị đồng. **Luôn là 0** tới khi có CHI-01 và THU.
- `memberCount`: số người trong quỹ, gồm chủ quỹ và người chỉ thêm bằng tên. Người đã xóa tài khoản không tính.
- Chưa có trường giao dịch gần nhất (FR-034): SO-01 thêm khi có bảng giao dịch. Trước đó app hiện "chưa có giao dịch".
- `isTypeLocked`: quỹ đã từng có giao dịch, khóa cả `type` và `customTypeName`.
- `deleteBlockReason`: 0 xóa được, 1 đã có giao dịch, 2 còn người khác đang có tài khoản trong quỹ (người đã xóa tài khoản không tính). Chỉ nói về trạng thái quỹ; quyền xem ở `isOwner`.

### `FundSummaryDto`

`id`, `name`, `type`, `customTypeName`, `imageUrl`, `balance`, `isOwner`. Cùng ý nghĩa như trên.

## POST `/`

```json
{
  "requestId": "0d9c2c1e-…", "name": "Đà Lạt tháng 3", "type": 1,
  "customTypeName": null, "description": null, "requiresApproval": true
}
```

| Trường | Quy tắc |
|---|---|
| `requestId` | Bắt buộc, UUID khác rỗng. App sinh khi mở màn tạo quỹ, gửi lại **nguyên mã đó** ở mọi lần thử |
| `name` | Bắt buộc, 1–60 ký tự, chỉ dấu cách là trống. Máy chủ bỏ dấu cách hai đầu |
| `type` | Bắt buộc, 1–5 |
| `customTypeName` | Tối đa 30. Bỏ qua khi `type` khác 5. Trống → `null` |
| `description` | Tối đa 300. Trống → `null` |
| `requiresApproval` | Không gửi → `true` |

- **201** + `FundDetailDto`, header `Location`: vừa tạo. Người gọi là chủ quỹ, `balance = 0`.
- **200** + `FundDetailDto`: lần gửi trước với cùng `requestId` đã tạo xong. Trả quỹ **như đã lưu**, không ghi đè. App so với form; khác
  thì gọi `PUT`.
- Ảnh gửi tiếp bằng `PUT /{fundId}/image`. Ảnh lỗi không làm mất quỹ.

## GET `/`

**200** + mảng `FundSummaryDto`, mới tham gia trước. Không có quỹ nào → mảng rỗng. Quỹ đã xóa không xuất hiện.

## GET `/{fundId}`

**200** + `FundDetailDto`.

## PUT `/{fundId}`

Gửi đủ các trường, giá trị gửi lên thay giá trị cũ:

```json
{ "name": "Đà Lạt 2027", "type": 1, "customTypeName": null, "description": null, "requiresApproval": false }
```

Quy tắc như `POST`, trừ `requiresApproval` là **bắt buộc**.

- **200** + `FundDetailDto` sau khi lưu.
- Loại đã khóa: gửi lại đúng `type` và `customTypeName` đang có thì các trường khác vẫn lưu. Gửi khác → 409 / 3134, **không lưu gì**.
- Đổi `type` không làm đổi `requiresApproval`; máy chủ lưu đúng giá trị app gửi.
- Không có gì thay đổi → 200, không thêm nhật ký.

## PUT `/{fundId}/image`

`multipart/form-data`, field `image`: JPEG, PNG hoặc WebP theo nội dung thật, tối đa 10 MB. Cả request tối đa 11 MB.

**200** + `FundDetailDto`. Ảnh cũ bị xóa sau khi lưu xong. Có lỗi → ảnh đang dùng giữ nguyên.

## DELETE `/{fundId}/image`

**200** + `FundDetailDto` với `imageUrl = null`. Quỹ vốn không có ảnh → vẫn 200.

## DELETE `/{fundId}`

**204**. Quỹ biến mất khỏi danh sách của mọi người và link mời không còn dùng được. Gọi lần hai → 404, app coi như đã xóa.
App hỏi xác nhận trước khi gọi.

## Mã lỗi

| HTTP | Mã | Khi nào | App nên làm |
|---|---|---|---|
| 400 | 106 – 111 | Thiếu, quá dài hoặc sai dạng trường | Chỉ rõ ô sai |
| 401 | — | Chưa đăng nhập | Luồng làm mới token |
| 422 | 3006, 3007, 3011 | Ảnh sai định dạng, quá lớn, không có tệp | Nêu lý do, giữ các ô khác |
| 404 | **3132** `FundNotFound` | Sai mã, đã xóa, hoặc không phải thành viên. Không phân biệt ba trường hợp | Về danh sách quỹ |
| 403 | **3133** `FundOwnerRequired` | Thành viên nhưng không phải chủ quỹ | Tải lại chi tiết |
| 409 | **3134** `FundTypeLocked` | Đổi loại hoặc tên loại khi đã từng có giao dịch | Tải lại, khóa ô loại, giữ các ô khác |
| 409 | **3135** `FundHasTransactions` | Xóa quỹ đã từng có giao dịch | Nêu lý do |
| 409 | **3136** `FundHasOtherMembers` | Xóa quỹ còn người khác đang có tài khoản | Nêu lý do |
| 409 | **3137** `FundCreateConflict` | `requestId` đã dùng cho quỹ không còn hoặc không phải của người gọi | Sinh mã mới, gửi lại |
| 409 | **3138** `FundOwnershipTransferRequired` | `DELETE /api/User` khi còn là chủ quỹ có người khác có tài khoản. TK-05 thay bằng luồng chọn chủ quỹ mới | Nêu lý do |

Thứ tự kiểm: đầu vào (400) → có phải thành viên (404) → có phải chủ quỹ (403) → trạng thái quỹ (409) hoặc tệp ảnh (422).

## Việc phía app

- `lib/api`, `types`, `testing/flow/fakeBackend.ts`: thêm nhóm quỹ.
- `constants/errorCode.ts`, `errorMessage.ts`, `lib/i18n/en.ts`: thêm 3132–3138. Mã ảnh 3006, 3007, 3011 đã có.
- `constants/fieldLimits.ts`: tên 60, tên loại 30, mô tả 300, ảnh quỹ 10 MB.
- Tính độ dài bằng `String.length` như máy chủ (biểu tượng cảm xúc tính là 2).
- Ảnh HEIC của iPhone phải chuyển sang JPEG trước khi gửi.
- Trang chi tiết quỹ (FR-034) đọc `GET /{fundId}`. Nút sửa chỉ hiện khi `isOwner = true` (FR-033).
- "Tính năng đang phát triển" (FR-032) nằm hoàn toàn ở app.
- Chọn sẵn Du lịch, chọn sẵn Có, biểu tượng, màu nền, lời nhắc khi chọn Không và bước mời sau khi tạo đều nằm ở app.
