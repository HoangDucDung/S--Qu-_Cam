# Contract: Quy tắc dùng chung về quỹ

Dành cho các tính năng chạm vào quỹ: TV-01, CHI-01, THU, MB-04, CHI-04, MB-02, TK-05. Bảng và trường: [data-model.md](../data-model.md).

001 cung cấp bảng, quyền và khóa. Những dòng ghi "tính năng đó làm" **chưa có mã** ở 001.

## 1. Khóa trước, kiểm sau

Thao tác nào thay đổi quỹ, thành viên hoặc khoản thu chi đều theo đúng thứ tự:

1. Mở transaction.
2. `IFundRepository.GetForUpdateAsync(fundId)` — câu đọc đầu tiên trong transaction. Khóa dòng quỹ tới khi transaction kết thúc.
3. Kiểm quyền và điều kiện bằng `IFundManager`.
4. Ghi, kèm nhật ký nếu có, rồi commit một lần.

Cần khóa nhiều quỹ (TK-05) → khóa theo thứ tự `Id` tăng dần để không deadlock.

## 2. Quyền

| Hàm của `IFundManager` | Kết quả |
|---|---|
| `EnsureMember` | Không phải thành viên đang có tài khoản, hoặc quỹ đã xóa → 404 / 3132 |
| `EnsureOwner` | Gồm `EnsureMember`. Không phải chủ quỹ → 403 / 3133 |
| `EnsureTypeEditable` | Đã từng có giao dịch → 409 / 3134 |
| `EnsureDeletable` | Đã từng có giao dịch → 3135; còn người khác đang có tài khoản trong quỹ → 3136 (409). Người đã xóa tài khoản không tính |

Sprint 1 chỉ có hai vai trò. Chủ quỹ cũng là người giữ tiền.

## 3. Nghĩa vụ của từng tính năng

| Tính năng | Phải làm | Vì sao |
|---|---|---|
| Ghi khoản thu chi đầu tiên (CHI-01, THU) | Dưới khóa, nếu `FirstTransactionAt` là `null` thì gán giờ hiện tại, **kể cả khi khoản đó Chờ duyệt** | FR-014, FR-017 |
| CHI-01, THU, MB-04, CHI-04 | Không bao giờ đưa `FirstTransactionAt` về `null`, kể cả khi từ chối, hủy hoặc xóa khoản | FR-014 |
| CHI-01, THU | Chốt trạng thái của khoản theo `RequiresApproval` **lúc ghi**. Khoản của chủ quỹ luôn có hiệu lực ngay | FR-015, FR-022 – FR-024 |
| Mọi tính năng đổi số dư | Chỉ sửa `Balance` dưới khóa, trong cùng transaction với khoản thu chi | FR-030 |
| CHI-01, THU | Điền `TotalIncome`, `TotalExpense` ở `GetOverviewAsync`, chỉ tính khoản đã có hiệu lực | FR-034 |
| SO-01 | Thêm tối đa 3 giao dịch gần nhất vào chi tiết quỹ; khoản chờ duyệt, bị từ chối chỉ trả cho chủ quỹ và người ghi | FR-031, FR-034 |
| CHI-01 | Danh sách hạng mục lấy theo `Type` lúc ghi; thêm bảng hạng mục của spec vào mã | FR-020 |
| CHI-01, THU, CHI-04 | Người ghi, người đóng, người trả hộ trỏ tới `FundMembers.Id`, không trỏ tới tài khoản | TK-05 giữ lịch sử |
| Mọi bảng mới thuộc quỹ | Khóa ngoại tới `Funds` và tới `FundMembers` đều `CASCADE` | Xóa tài khoản xóa cứng quỹ không còn ai; thiếu `CASCADE` thì việc xóa bị lỗi |
| TV-01, tham gia quỹ | Dưới khóa: quỹ đã xóa → lời mời không dùng được; thêm `FundMembers` có `UserId` | US4.1, edge case chạy song song |
| TV-01, thêm bằng tên | `UserId = null`, `AccountDeletedAt = null`. Không ngăn xóa quỹ | Edge case của spec |
| TV-05, rời quỹ | Tự quyết cách đánh dấu người đã rời, và người đã rời có còn tính là "đã tham gia" không | Ngoài phạm vi 001 |
| MB-02, đọc nhật ký | Xếp theo `Id` giảm dần. Khi có dòng về khoản thu chi, thêm cột trỏ tới khoản và ẩn khoản chờ duyệt, bị từ chối với người khác | FR-031 |
| TK-05 | Các bước ở [data-model.md](../data-model.md#xóa-tài-khoản). Chuyển quyền: đổi `OwnerUserId` dưới khóa, ghi `OwnerTransferred` | TK-05 FR-007, FR-008, FR-016 |

## 4. Lời mời của quỹ đã xóa

[Hợp đồng xem trước lời mời](../../002-dang-ky-dang-nhap/contracts/invitation-preview.md) trả 404 khi quỹ đã xóa. Query filter trên `Funds` đã lọc quỹ xóa
mềm, nên với quỹ đã xóa, TV-01 chỉ cần đi qua `Funds`, không dùng `IgnoreQueryFilters`.

Khi có TK-05, TV-01 còn phải từ chối lời mời của quỹ có chủ đang chờ xóa tài khoản, xem
[deletion-integration.md](../../003-xoa-tai-khoan/contracts/deletion-integration.md#2-từng-tính-năng).
