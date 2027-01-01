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
- Khi chờ: dòng "Đang đăng nhập" dưới hai nút, khóa cả hai nút. Lúc thường không có dòng này (theo prototype màu cam).
- Dòng đồng ý dưới hai nút (FR-006): "Bằng cách tiếp tục bạn đồng ý với **Điều khoản sử dụng** và **Chính sách quyền riêng tư**". Hai cụm từ là
  link màu `brand.link`, `accessibilityRole="link"`, vùng chạm ≥ 44; bấm mở `LegalDocumentSheet` của văn bản tương ứng, đóng bảng là về
  màn này (US1.4). Không có ô đánh dấu. Bản tiếng Anh: "By continuing you agree to the Terms of Use and Privacy Policy".
- Lỗi: khối đỏ nằm trên hai nút, `accessibilityRole="alert"`.
- Màn khác trả lỗi về đây bằng tham số `notice`, chỉ nhận: `suspended` (tài khoản bị khóa), `apple-failed` (Apple lỗi), `apple-retry`
  (`state` sai hoặc quá hạn), `apple-network` (mất mạng), `apple-unavailable` (503 / 1025), `apple-invalid` (401 / 1002), `register-failed`
  (422 / 1007), `server-error` (5xx khác). Giá trị khác thì bỏ qua. Không đưa câu chữ hay token vào tham số.

## `auth/confirm-account` — xóa (spec cập nhật 2027-01-01, lần 2)

Không còn bước xác nhận tên và điều khoản. Xác nhận xong ở Google hoặc Apple là vào thẳng `(tabs)/index`.

## `auth/apple` (Android)

Màn chờ ngắn, chỉ có vòng xoay và "Đang đăng nhập". Xong thì `replace`, không để lại trong lịch sử.

## `(tabs)/index` — "Vào danh sách quỹ trống"

Đầu màn cam có hình đồng xu: "Xin chào," và tên (bấm mở Cá nhân), "Tổng số dư", "0 đ", nhãn "Chưa có quỹ nào". Thân trắng: ba thẻ hình; "Tạo quỹ đầu tiên"; "Chuyến đi, đội bóng, gia đình hay lớp học. Cả nhóm cùng biết tiền đi đâu."
Nút "Tạo quỹ" và mục "Thông báo" ở thanh tab tạm mở bảng "Tính năng đang phát triển" (`showComingSoon`). Q-01, Q-02 thay số dư và cho nút mở màn tạo quỹ.

**Báo tài khoản mới** (FR-010, US2.4): khi `login/*` trả `isNewAccount = true`, đầu màn hiện khối thông báo (không phải khối lỗi,
`accessibilityRole="alert"`) có nút đóng:

- "Đã tạo tài khoản mới bằng {Google/Apple}"
- "Nếu bạn từng dùng Sổ Quỹ bằng cách khác, hãy đăng xuất rồi chọn lại cách cũ để thấy các quỹ của mình."

Chỉ hiện một lần cho lần đăng nhập đó, giữ trong bộ nhớ, không persist. Mở lại app thì không hiện.

## `(tabs)/profile` — "Trang tài khoản", "Xác nhận đăng xuất"

- Tiêu đề "Cá nhân", ảnh hoặc chữ cái đầu, tên, email, nhãn cách đăng nhập nếu có `loginProviders`.
- Nhóm "Tài khoản": Hồ sơ cá nhân, Tài khoản ngân hàng nhận tiền (*), Điều khoản sử dụng, Chính sách quyền riêng tư.
- Nhóm "Cài đặt và trợ giúp": Ngôn ngữ, Cài đặt thông báo (*), Khóa ứng dụng (*), Hướng dẫn người mới (*), Góp ý và báo lỗi (*).
- Cuối màn: Đăng xuất, rồi Xóa tài khoản (hành vi xóa do TK-05 đổi). (*) chưa làm, bấm vào mở "Tính năng đang phát triển".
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
