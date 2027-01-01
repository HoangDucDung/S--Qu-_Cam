# Contract: Ràng buộc với tính năng khác và tác vụ nền

Bổ sung cho [fund-domain.md của 001](../../001-tao-sua-quy/contracts/fund-domain.md). Những dòng ghi tên tính năng chưa có là nghĩa vụ khi viết tính năng đó.

## 1. Mọi bảng mới có dữ liệu của người dùng

| Dữ liệu | Phải làm |
|---|---|
| Thuộc quỹ | FK tới `Funds` và tới `FundMembers` đều `CASCADE`, để xóa quỹ là xóa hết. Người ghi, người đóng trỏ tới `FundMembers.Id`, không trỏ tới tài khoản và không chép tên, email |
| Thuộc riêng tài khoản | Xóa tường minh trong bước 6 của [transaction xóa hẳn](../data-model.md#transaction-xóa-hẳn) |
| Tệp | Lưu ở `<khu>/<fundId>/` hoặc `<khu>/<userId>/`, để `IFileStorage.DeleteOwnerAsync` dọn được |

Dữ liệu của người **đang chờ xóa** vẫn hiện bình thường trong quỹ.

## 2. Từng tính năng

| Tính năng | Phải làm | Yêu cầu |
|---|---|---|
| TV-01, xem trước và tham gia bằng link | Chủ quỹ có yêu cầu `Pending` → lời mời không dùng được, cùng phản hồi 404 như lời mời hết hạn. Không đánh dấu gì lên lời mời, nên hủy yêu cầu là link chạy lại | Edge case link mời |
| TV-01, tham gia | Khóa dòng `Funds` **trước khi** kiểm điều kiện trên, rồi thêm thành viên trong cùng transaction | Edge case "vừa tham gia" |
| Mọi nơi trả thành viên | Có trường báo đã xóa tài khoản, lấy từ `AccountDeletedAt`; khi có giá trị thì không trả ảnh, email hay thông tin nào khác ngoài tên | FR-016, US3.2 |
| MB-02, nhật ký | Đọc được `OwnerTransferred` và `field = owner` (mã thành viên), đổi sang tên khi hiển thị | US2.2, US3.3 |
| THU-02, khoản đóng | Cung cấp số tiền còn thiếu của một người ở mọi quỹ để điền `outstandingContributions` | FR-005 |
| CHI-04, ứng trước | Quỹ còn nợ người xóa: quyết định có nhắc trong preview không. Spec chưa nói | — |
| TB-01, thông báo | Gộp `FundOwnerTransfers` chưa xem vào trung tâm thông báo | FR-008 |
| TV-04, TV-06 | Người giữ quỹ riêng xóa tài khoản | Assumptions của spec |

Kiểm "chủ quỹ đang chờ xóa" và "tài khoản đang chờ xóa" qua `IAccountDeletionRequestRepository.HasPendingAsync(userId)`, không tự truy vấn bảng.

## 3. Tác vụ nền

`AccountDeletionWorker` chạy trong Business API. Mỗi phút:

1. Xóa các lần xác nhận danh tính hết hạn mà chưa dùng.
2. Lấy tối đa 20 yêu cầu `Pending` hoặc `DataDeleted` có `NextAttemptAt` đã tới và không ai giữ; nhận từng cái bằng `LeaseUntil` (10 phút).
3. Xử lý từng cái trong scope DI riêng. Một yêu cầu lỗi không làm dừng yêu cầu khác.

| Trạng thái | Việc | Lỗi thì |
|---|---|---|
| `Pending`, chưa gửi email 1 | Gửi email ghi nhận | Lùi lịch; không cản việc xóa đúng ngày |
| `Pending`, tới ngày | [Transaction xóa hẳn](../data-model.md#transaction-xóa-hẳn) | Rollback, lùi lịch, vẫn `Pending` |
| `DataDeleted` | Email hoàn tất → ngắt quyền từng nhà cung cấp → xóa tệp. Việc nào xong thì ghi lại ngay, lần sau bỏ qua | Lùi lịch; các việc còn lại vẫn chạy, trừ ngắt quyền chờ email tối đa 24 giờ |

Email có thể bị gửi hai lần nếu máy chủ tắt đúng giữa lúc gửi và lúc ghi lại; chấp nhận được. Mọi việc khác lặp lại không có tác dụng phụ.

### Theo dõi

| Sự kiện | Mức log |
|---|---|
| Xóa hẳn xong, kèm số giờ kể từ ngày hẹn | Information |
| Một lần thử thất bại | Warning |
| Quá ngày hẹn 24 giờ mà còn `Pending`; bỏ cuộc ở ngày 20 | **Error**, phải có cảnh báo |

Chỉ ghi mã yêu cầu. Câu kiểm đúng hạn (SC-003), kết quả phải là 0:

```sql
SELECT COUNT(*) FROM AccountDeletionRequests
WHERE Status IN (1, 3) AND RequestedAt < UTC_TIMESTAMP() - INTERVAL 20 DAY;
```

Business API tắt thì không có gì bị xóa. Chạy lại là tự làm tiếp các yêu cầu đã quá hạn.

## 4. Cấu hình mới

| Khóa | Ý nghĩa | Bí mật |
|---|---|---|
| `AccountDeletionConfig:EncryptionKey` | 32 byte base64. Mất hoặc đổi khóa → không ngắt được quyền và không gửi được email của yêu cầu đang dở | Có |
| `GoogleConfig:ClientSecret` | Của web client | Có |
| `GoogleConfig:TokenUrl`, `RevokeUrl` | Endpoint của Google | Không |
| `GoogleConfig:WebOrigin` | Origin của trang web | Không |
| `AppleConfig:TeamId`, `KeyId`, `PrivateKey` | Đã có, đang trống; giờ **bắt buộc** để xóa tài khoản | `PrivateKey` |
| `AppleConfig:AndroidReauthRedirectUri`, `WebRedirectUri` | Phải trùng từng ký tự với khai báo ở Services ID | Không |

`AppleConfig:ClientIds` giữ quy ước của TK-01: bundle ID đứng đầu, Services ID thứ hai. Khóa bí mật nạp từ user-secrets hoặc biến môi trường, không đưa vào git. Khóa mã hóa trong `Config/`
chỉ là giá trị cho máy phát triển.
