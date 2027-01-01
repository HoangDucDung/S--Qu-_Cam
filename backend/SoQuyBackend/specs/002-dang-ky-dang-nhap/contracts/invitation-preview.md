# Contract: Xem trước lời mời

**Trạng thái**: chốt hợp đồng, **chưa viết mã được**. Cần bảng quỹ (Q-01) và lời mời (TV-01).

## GET `/api/Invitations/{code}`

Business API (cổng 5377). Ẩn danh, chỉ đọc.

### 200 — lời mời còn hiệu lực

```json
{ "fundName": "Đà Lạt tháng 3", "inviterName": "Nguyễn An" }
```

Chỉ có đúng hai trường này (FR-014). Không trả `fundId`, số dư, giao dịch, số lượng hoặc danh sách thành viên. Test phải kiểm DTO
có đúng hai thuộc tính, để không ai vô tình thêm trường.

### 404 — không dùng được

`InvitationUnavailable`, mã số trống kế tiếp trong dải 3000–3999 khi viết mã. Cùng một phản hồi cho mọi lý do: sai mã, hết hạn, bị
thu hồi, quỹ đã xóa. Không kèm tên quỹ (US3.4).

## Ràng buộc cho TV-01

- Mã lời mời sinh ngẫu nhiên từ 128 bit trở lên, không đoán được.
- Tham gia quỹ là endpoint riêng, bắt buộc đăng nhập, và kiểm lại hiệu lực lúc tham gia. Lời mời hết hạn trong lúc đăng nhập thì
  tài khoản vẫn còn, app báo và về danh sách quỹ.

## Giữ lời mời qua đăng nhập (FR-015)

App lưu mã lời mời, đăng nhập hoặc tạo tài khoản, rồi mở lại đúng lời mời. Auth API không nhận mã lời mời.
