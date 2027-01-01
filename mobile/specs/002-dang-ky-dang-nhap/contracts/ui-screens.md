# Contract: Màn hình

Thiết kế: [Giao diện màn hình, trang TK-01](https://claude.ai/artifact/KVT5m1m5f6ARmNvw4MKkVJ). Mọi chuỗi bọc `t('…')` và có bản tiếng Anh.

## Token màu cam

| Token app | Giá trị | Dùng cho |
|---|---|---|
| `brand.primary` / `onPrimary` | `#FF7A00` / `#1F1206` | Nút chính, đầu màn |
| `brand.link` (mới) | `#B84300` | Chữ và icon màu cam trên nền trắng |
| `brand.background`, `surface` | `#FFFFFF` | Nền màn, bảng trượt |
| `brand.surfaceMuted` / `accentSoft` | `#FFF5EA` / `#FFE8D1` | Khối nhóm / nền icon |
| `brand.textOnDark` / `textOnDarkMuted` | `#1F1206` / `#6E5B4B` | Chữ chính / phụ |
| `brand.border` / `line` (mới) | `#A08672` / `#F0E2D3` | Viền ô nhập / đường kẻ |
| `error` / `errorBg` | `#C21A3A` / `#FFE4E8` | Lỗi |

- Nút cao 56, bo tròn hết, không viền mực, không bóng cứng. Ô nhập cao 58, bo 16. Thân màn bo 32 ở hai góc trên, đè lên phần cam 30.
- Tiêu đề: Unbounded Bold 26/36, 20/28, 16/24. Thân: Be Vietnam Pro 15/22, chú thích 13/18.

## `auth/login` — "Mở ứng dụng lần đầu", "Đang đăng nhập", "Mất mạng khi đăng nhập"

- Nền cam, ba thẻ hình (du lịch, gia đình, câu lạc bộ) là trang trí, ẩn với trình đọc màn hình.
- Tiêu đề: "Cả nhóm cùng biết tiền đi đâu". Phụ: "Sổ Quỹ chỉ ghi chép. Tiền vẫn nằm ở chủ quỹ của nhóm."
- Nút "Tiếp tục với Google" (trắng, viền) rồi "Tiếp tục với Apple" (mực). **Cả hai luôn hiện trên iOS và Android.**
- Dòng dưới: "Không cần đặt mật khẩu. Người mới và người cũ dùng chung hai nút này." Khi chờ: "Đang đăng nhập", khóa cả hai nút.
- Lỗi: khối đỏ nằm trên hai nút, `accessibilityRole="alert"`.
- Màn khác trả lỗi về đây bằng tham số `notice`, chỉ nhận: `expired` (phiên xác nhận hết hạn), `suspended` (tài khoản bị khóa), `apple-failed`
  (Apple lỗi), `apple-retry` (`state` sai hoặc quá hạn). Giá trị khác thì bỏ qua. Không đưa câu chữ hay token vào tham số.

## `auth/confirm-account` — khung 3, 4 và bốn trường hợp khác khi tạo tài khoản

- Đầu cam: nút "Quay lại", "Tạo tài khoản mới", "Đang dùng Google" hoặc "Đang dùng Apple", email hoặc "Email được Apple ẩn".
- Ghi chú: "Chưa có tài khoản nào dùng cách đăng nhập này. Nếu bạn từng dùng Sổ Quỹ, hãy chọn lại cách cũ để thấy các quỹ của mình." và
  link "Chọn cách đăng nhập khác".
- Ô "Tên hiển thị", bộ đếm `n/50`, gợi ý "Tên mọi người hay gọi bạn", chú thích "Mọi người trong quỹ sẽ thấy tên này."
- Ô đánh dấu (`accessibilityRole="checkbox"`), **chưa đánh dấu sẵn**: "Tôi đồng ý với điều khoản sử dụng và chính sách quyền riêng tư".
  Link "Đọc điều khoản", "Đọc chính sách" mở `LegalDocumentSheet`; đọc xong vẫn giữ dữ liệu đã nhập.
- Nút cố định ở đáy, ngoài vùng cuộn: "Tạo tài khoản" → "Đang tạo tài khoản" → "Thử lại" khi lỗi mạng.
- Nút vẫn bấm được khi còn thiếu; bấm thì chỉ rõ mục còn thiếu.
- Mở thẳng màn này khi không có `PendingSignUp` → về `auth/login`.

## `auth/apple` (Android)

Màn chờ ngắn, chỉ có vòng xoay và "Đang đăng nhập". Xong thì `replace`, không để lại trong lịch sử.

## `(tabs)/index` — "Vào danh sách quỹ trống"

"Xin chào," và tên; ba thẻ hình; "Tạo quỹ đầu tiên"; "Chuyến đi, đội bóng, gia đình hay lớp học. Cả nhóm cùng biết tiền đi đâu."
Số dư và nút "Tạo quỹ" do Q-01 thêm.

## `(tabs)/profile` — "Trang tài khoản", "Xác nhận đăng xuất"

- Tiêu đề "Cá nhân", ảnh hoặc chữ cái đầu, tên, email, nhãn cách đăng nhập nếu có `loginProviders`.
- Bỏ dòng mật khẩu. Giữ thông tin chung, ngôn ngữ, điều khoản, xóa tài khoản (hành vi xóa do TK-05 đổi).
- Dòng "Đăng xuất", phụ "Chỉ trên máy này" → bảng trượt "Đăng xuất khỏi máy này?" / "Các quỹ của bạn vẫn còn nguyên. Những máy khác không
  bị đăng xuất." / "Đăng xuất" (mực) / "Ở lại".

## Link mời — BỊ CHẶN, làm cùng TV-01

| Khung | Nội dung chính |
|---|---|
| Mở link khi chưa đăng nhập | "{người mời} mời bạn vào quỹ", tên quỹ, "Số dư, giao dịch và danh sách thành viên chỉ hiện sau khi bạn đăng nhập và vào quỹ.", nút "Tham gia quỹ", "Để sau" |
| Đăng nhập từ lời mời | Như `auth/login`, tiêu đề "Đăng nhập để vào quỹ", phụ là tên quỹ, có nút "Quay lại lời mời" |
| Trở lại lời mời | "Bạn sẽ vào quỹ với tên {tên}.", nút "Vào quỹ", "Để sau" |
| Đã vào quỹ | Trang quỹ và thông báo "Bạn đã vào quỹ" |
| Link hết hạn | "Link mời không dùng được", "Link đã hết hạn hoặc đã bị tắt. Hãy nhờ người mời gửi link mới." |
