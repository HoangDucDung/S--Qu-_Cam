# Research: Q-01 Tạo và sửa quỹ (backend)

**Ngày**: 2027-01-01 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

## Hiện trạng ảnh hưởng tới thiết kế

Đọc từ mã nguồn, chưa chạy thử. Chưa có bảng, service hoặc endpoint nào về quỹ.

| # | Hiện trạng | Ảnh hưởng | Xử lý |
|---|---|---|---|
| H1 | `StorageConfig:MaxFileSizeBytes` = 5 MB, dùng chung cho mọi ảnh | Spec cho ảnh quỹ tới 10 MB | R5 |
| H2 | Xóa tài khoản xóa cả thư mục `<khu>/<userId>/` ở mọi khu | Ảnh quỹ lưu theo người tải lên sẽ mất khi người đó xóa tài khoản, dù quỹ còn | R5 |
| H3 | `DELETE /api/User` xóa tài khoản ngay, không biết tới quỹ | Để lại quỹ không có chủ | R7 |
| H4 | `BaseEntity.CreatedAt` lấy `DateTime.Now`, API trả ngày giờ không kèm múi giờ | Nhật ký "lúc nào" sai lệch khi máy chủ đổi múi giờ | R6 |
| H5 | Xóa mềm là quy ước nhưng chưa bảng nào có query filter | Phải tự đặt cho bảng mới | data-model |
| H6 | Enum trong JSON là số (không có bộ chuyển sang chuỗi) | `type` trả về dạng số | contracts |

## R1. Chủ quỹ là một cột của quỹ

- **Decision**: `Funds.OwnerUserId` NOT NULL, FK RESTRICT tới tài khoản. Chủ quỹ vẫn có dòng trong `FundMembers`. Vai trò trả về API
  được suy ra, không lưu thêm.
- **Rationale**: "Đúng một chủ quỹ" do cấu trúc bảng bảo đảm, chuyển quyền là một lần cập nhật. RESTRICT biến lỗi quên xử lý quỹ khi
  xóa tài khoản thành lỗi thấy ngay, thay vì một quỹ không có chủ (SC-005 của TK-05).
- Người giữ tiền = chủ quỹ (FR-003), nên không có trường thứ hai. Giao diện cũng không hỏi.
- **Alternatives considered**:
  - Cột `Role` trên `FundMembers`: phải thêm cột sinh + UNIQUE để chặn hai chủ, không chặn được trường hợp không có chủ, và chuyển
    quyền phải lưu hai lần đúng thứ tự vì UNIQUE kiểm ngay.
  - `OwnerMemberId` trỏ tới `FundMembers`: khóa ngoại vòng, tạo quỹ phải lưu hai lần.
  - Làm sẵn bảng vai trò cho TV-04: chưa cần tới sprint 5.

## R2. Mọi thứ trỏ tới thành viên, không trỏ tới tài khoản

- **Decision**: `FundMembers.Id` là danh tính trong quỹ. Nhật ký, và sau này là giao dịch và khoản đóng, trỏ tới mã này. `UserId` có thể
  trống; `AccountDeletedAt` phân biệt người đã xóa tài khoản với người chỉ được thêm bằng tên.
- Tên của người còn tài khoản đọc từ hồ sơ; `DisplayName` là bản chụp dùng khi không còn tài khoản.
- **Rationale**: TK-05 chỉ cần gỡ một cột, lịch sử không đổi và không còn mã tài khoản nào sót lại.
- **Alternatives considered**: nhật ký trỏ tới tài khoản và chép tên vào từng dòng (tên cũ kẹt lại khi đổi hồ sơ, phải quét nhiều bảng
  lúc xóa); giữ tài khoản đã ẩn danh thay vì xóa (trái yêu cầu xóa hẳn của TK-05).

## R3. Bấm tạo nhiều lần chỉ ra một quỹ

- **Decision**: App sinh `requestId` (UUID) khi mở màn tạo quỹ và gửi lại đúng mã đó ở mọi lần thử. `Funds.CreateRequestId` UNIQUE. Trùng
  khóa → `DuplicateKeyException` (đã có từ TK-01) → tìm quỹ có mã đó **mà người gọi đang là chủ quỹ**, trả 200 kèm quỹ đã có. Không
  tìm thấy → 409 / 3137, app sinh mã mới.
- Lần đầu trả 201. Quỹ đã có **không** bị ghi đè; nếu người dùng đã sửa form sau lần mất mạng, app so nội dung trả về rồi gọi `PUT`.
- **Rationale**: Tên được phép trùng nên không có khóa tự nhiên nào khác. Ràng buộc DB đúng cả khi các yêu cầu chạy song song, và
  xử lý luôn trường hợp đã tạo xong nhưng mất phản hồi.
- **Alternatives considered**: chỉ khóa nút ở app (không đỡ được mất phản hồi); coi trùng tên trong vài giây là một (trái FR-006);
  app tự chọn `Id` của quỹ (để client quyết khóa chính).

## R4. Khóa loại và chặn xóa, đúng cả khi chạy song song

- **Decision**:
  - Cột `FirstTransactionAt` cho biết quỹ **đã từng** có giao dịch. Tính năng ghi khoản đầu tiên đặt giá trị, không ai xóa giá trị này.
  - Mọi thao tác sửa quỹ, xóa quỹ, thêm thành viên có tài khoản và ghi khoản thu chi đều bắt đầu bằng `SELECT … FOR UPDATE` trên dòng
    `Funds`, kiểm điều kiện, rồi ghi trong cùng transaction.
  - Câu khóa phải là câu đọc **đầu tiên** trong transaction: InnoDB chụp dữ liệu ở lần đọc thường đầu tiên, và EF không ghi đè
    entity đã theo dõi, nên đọc trước rồi mới khóa sẽ kiểm trên dữ liệu cũ. Cần kiểm quyền sớm (trước khi ghi tệp ảnh) thì đọc
    bằng `AsNoTracking` trước khi mở transaction, và kiểm lại sau khi khóa.
- **Rationale**: FR-014 tính cả khoản bị từ chối và đã hủy, nên một mốc không bao giờ xóa là định nghĩa chính xác nhất. 001 kiểm thử được
  quy tắc ngay dù chưa có bảng giao dịch. Khóa dòng khiến người đến sau chờ rồi kiểm lại trên dữ liệu mới, đúng edge case cuối của spec.
- **Alternatives considered**:
  - `EXISTS` trên bảng giao dịch: bảng chưa có; và giao dịch xóa mềm hoặc dọn sau này sẽ vô tình mở khóa loại quỹ.
  - `Serializable`: hai yêu cầu cùng đọc rồi cùng ghi sẽ deadlock (1213) và thành lỗi 500.
  - Cột phiên bản (khóa lạc quan): mọi tính năng thêm thành viên hoặc giao dịch phải nhớ tăng phiên bản, và phải viết phần thử lại.

## R5. Ảnh quỹ

- **Decision**:
  - Tạo quỹ bằng JSON, ảnh gửi sau bằng `PUT /Funds/{id}/image`. Ảnh lỗi thì quỹ vẫn còn, app báo lý do và cho thử lại.
  - Khu lưu mới `StorageArea.Funds`, khóa `funds/<fundId>/<guid>.<ext>`: thư mục theo **quỹ**, không theo người tải lên (H2).
  - Giới hạn riêng `StorageConfig:MaxFundImageSizeBytes` = 10 MB. Ảnh đại diện giữ 5 MB. `IImageUploadManager` thêm một overload nhận giới hạn.
- **Rationale**: Dùng lại nguyên mẫu ảnh đại diện, kể cả thứ tự ghi tệp → lưu DB → xóa tệp cũ. Yêu cầu tạo nhỏ nên thử lại nhanh khi mạng
  yếu. Màn sửa quỹ cũng cần đúng endpoint này.
- **Lệch với quy ước**: `CLAUDE.md` ghi `ownerId` lấy từ token. Ở đây là `fundId`, chỉ dùng sau khi máy chủ xác nhận người gọi là chủ quỹ.
- **Lưu ý**: iPhone có thể chọn ảnh HEIC; app phải chuyển sang JPEG, nếu không máy chủ trả 3006. Ảnh ở `/media` ai có đường dẫn cũng xem
  được, như ảnh đại diện; tên tệp không đoán được.
- **Alternatives considered**: một request multipart gồm cả ảnh (ảnh 10 MB phải gửi lại ở mỗi lần thử, và JSON có sẵn kiểm tra không
  dùng được); nâng giới hạn chung lên 10 MB (đổi hành vi ảnh đại diện ngoài ý muốn).

## R6. Nhật ký

- **Decision**: Một dòng cho mỗi lần lưu, cột `json` chứa các trường thật sự đổi. Lưu cùng `CommitAsync` với thay đổi của quỹ. Lưu mà không
  đổi gì → không ghi dòng nào. Thời gian UTC, API trả kèm `Z`.
- Ảnh: nhật ký chỉ ghi đặt, thay hoặc gỡ ảnh, vì tệp cũ bị xóa.
- 001 **chỉ ghi**. Endpoint và màn hình đọc nhật ký thuộc MB-02, vì còn phải ẩn dòng của khoản chờ duyệt (FR-031).
- **Rationale**: Ghi chung một transaction nên không thể có thay đổi mà thiếu nhật ký. Một lần lưu là một việc trong mắt người dùng.
- **Alternatives considered**: mỗi trường một dòng (một lần lưu thành nhiều dòng rời); interceptor của EF tự ghi (không biết ý nghĩa nghiệp
  vụ và người làm); dùng `UserAuditLogEntity` (bảng bảo mật của tài khoản, chưa dùng, gắn với `UserId`); giữ ảnh cũ để xem lại (tốn chỗ và
  giữ lại ảnh người dùng đã muốn bỏ).

## R7. Xóa tài khoản từ lúc có bảng quỹ tới khi có TK-05

- **Decision**: 001 sửa `DELETE /api/User` ở mức tối thiểu: quỹ chỉ có mình thì xóa theo; còn quỹ có người khác có tài khoản thì từ chối với
  409 / 3138; các dòng thành viên khác giữ tên và gỡ tài khoản. Các bước ở [data-model.md](./data-model.md#xóa-tài-khoản).
- **Rationale**: `CLAUDE.md` bắt buộc dữ liệu tính năng mới phải được xử lý khi xóa tài khoản, và RESTRICT sẽ làm API này lỗi 500 nếu không
  sửa. Trước TV-01 chưa ai vào được quỹ người khác, nên 3138 chưa xảy ra với người dùng thật.
- TK-05 thay bước 2 bằng chọn chủ quỹ mới và thay thời điểm chạy bằng lịch 14 ngày; các bước còn lại dùng lại.
- **Alternatives considered**: chờ TK-05 (hỏng API đang chạy); FK `SET NULL` / `CASCADE` để DB tự xử lý (mất tên thành viên, hoặc xóa quỹ
  của cả nhóm mà không ai hay).

## R8. Số dư

- **Decision**: Cột `Funds.Balance` `decimal(18,0)`, quỹ mới là 0. Chỉ tính năng thu chi sửa, trong transaction đang khóa dòng quỹ.
- **Rationale**: FR-004 kiểm được ngay, danh sách quỹ không phải cộng lại giao dịch, và khóa ở R4 vốn đã có. Tiền Việt không có phần lẻ.
- **Đánh đổi**: cột có thể lệch với tổng giao dịch nếu có lỗi; CHI-01 nên có phép đối chiếu.
- **Alternatives considered**: tính bằng `SUM` mỗi lần đọc (không thể lệch, nhưng phải xử lý trạng thái khoản và trả hộ ở mọi truy vấn, và
  trong 001 chỉ là số 0 viết cứng). CHI-01 vẫn đổi sang cách này được mà không đổi API.

## R9. Endpoint và mã lỗi

- **Decision**: Controller `Funds` ở Business API. Bảy thao tác: tạo, danh sách của tôi, chi tiết, sửa, đặt ảnh, gỡ ảnh, xóa.
  Sửa là `PUT` thay toàn bộ phần thông tin.
- Người ngoài quỹ → 404 (không lộ quỹ có tồn tại). Thành viên không phải chủ quỹ → 403. Quỹ không còn hợp lệ cho thao tác → 409.
- Mã 3132–3138, tiếp theo 3131 đang có.
- Danh sách không phân trang: số quỹ của một người nhỏ, mỗi dòng ít trường. Nếu sau này cần, thêm tham số có mặc định.
- Chi tiết trả sẵn `isTypeLocked` và `deleteBlockReason` để app khóa ô và nêu lý do trước khi bấm. Máy chủ vẫn kiểm lại khi lưu.
- **Alternatives considered**: `PATCH` từng trường (phải phân biệt "không gửi" với "xóa trống"); gộp danh sách và chi tiết một DTO
  (danh sách phải chạy thêm truy vấn điều kiện xóa cho từng quỹ).

## R10. Phần nào của spec thuộc 001

| Yêu cầu | Backend 001 | Nơi làm phần còn lại |
|---|---|---|
| FR-001 – FR-004, FR-006, FR-008, FR-010, FR-013 – FR-017 | Làm đủ | Màn hình: mobile |
| FR-005 | Trả `id` của quỹ ngay khi tạo | Mở bước mời: mobile, TV-01 |
| FR-007, FR-009, FR-025 | Nhận và trả `type`, `imageUrl` | Chọn sẵn Du lịch, biểu tượng, màu: mobile |
| FR-018 | Chặn xóa; quỹ chỉ có mình mất theo tài khoản (R7) | Luồng đầy đủ: TK-05 |
| FR-019 | API không có trường hạng mục chi nào | Mobile |
| FR-020 | Trả `type` của quỹ | Danh sách theo loại: CHI-01 |
| FR-021 – FR-024, FR-030, FR-031 | Lưu và trả `requiresApproval`; quy tắc dùng chung ở [fund-domain.md](./contracts/fund-domain.md) | CHI-01, THU, MB-04, CHI-04, MB-02 |
| FR-026 – FR-029 | Danh sách quỹ và chi tiết theo `fundId` | Điều hướng: mobile. Nội dung từng mục: SO-01, THU-02, TB-01, BC-01, TB-03 |
| FR-032 | Không có | Mobile |
| FR-033 | Trả `isOwner` ở danh sách và chi tiết | Nút sửa: mobile |
| FR-034 | Chi tiết trả thông tin quỹ, số dư, số người; tổng thu và tổng chi là 0 | Trang chi tiết: mobile. Tổng thu, tổng chi thật: CHI-01, THU. Giao dịch gần nhất: SO-01 |

FR-015 "chỉ áp dụng cho khoản ghi sau đó": 001 chỉ lưu giá trị mới. CHI-01 phải chốt trạng thái vào từng khoản **lúc ghi** và không xét lại
các khoản đang chờ khi quy tắc đổi.

## Việc phát hiện thêm, ngoài phạm vi

- `.specify/memory/constitution.md` còn là mẫu trống.
- `mobile/constants/errorCode.ts` chưa có 1025 của TK-01.
