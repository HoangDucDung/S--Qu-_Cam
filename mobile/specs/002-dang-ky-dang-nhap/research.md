# Research: TK-01 Đăng ký, đăng nhập (app)

**Ngày**: 2027-01-01 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

Quyết định phía máy chủ nằm ở `backend/SoQuyBackend/specs/002-dang-ky-dang-nhap/research.md` và không bàn lại ở đây.

## Nguồn

- Giao diện: [Giao diện màn hình, trang TK-01](https://claude.ai/artifact/KVT5m1m5f6ARmNvw4MKkVJ).
- Prototype: [Sổ Quỹ màu cam](https://claude.ai/artifact/R8xh8oDLV3nNLWS3CcVNr3).
- Mã backend trong thư mục làm việc: `login/*`, `register/*`, `login/apple/callback` đã viết, chưa commit. Chỉ đọc mã, chưa chạy.
- Mã app: lúc nghiên cứu chỉ đọc, chưa chạy. Hành vi thư viện kiểm lại khi viết mã (test luồng, chưa thử máy thật).

## Hiện trạng app so với spec

| # | Hiện trạng | Vi phạm | Xử lý |
|---|---|---|---|
| A1 | `useAuth` coi `login/google`, `login/apple` luôn trả token, lưu cả token rỗng | FR-010, US1.4 | R1 |
| A2 | Đồng ý điều khoản ngầm qua dòng chữ dưới nút | FR-006 | R1 |
| A3 | Nút Apple chỉ có trên iOS | FR-001 | R3 |
| A4 | Làm mới token gặp lỗi mạng hoặc 5xx → xóa phiên, đá về đăng nhập (nhánh `catch` của refresh trong `lib/apiClient.ts`) | FR-011 | R4 |
| A5 | `register/google`, `register/apple` chưa có trong `PUBLIC_AUTH_ENDPOINTS` → 401 nghiệp vụ có thể kích hoạt làm mới token | Edge case token hết hạn | R4 |
| A6 | `android:allowBackup="true"`, token nằm trong AsyncStorage → khôi phục sang máy mới có thể làm hai máy chung một phiên, rồi bị thu hồi (1013) | FR-012 | R5 |
| A7 | Đăng nhập xong phải tải hồ sơ mới vào app; hồ sơ lỗi thì báo lỗi dù token đã lưu | US2 | R1 |
| A8 | Khi thiếu tên, app hiện `username`. Backend mới đặt `username` = mã Guid | Hiện mã vô nghĩa | R6 |
| A9 | 503 / 1025 bị gộp vào câu "Máy chủ đang gặp sự cố" | Edge case Google, Apple lỗi | R7 |
| A10 | Google hỏi bằng Alert "tiếp tục với tài khoản cũ?" trước khi chọn | Lệch thiết kế, bất tiện khi dùng chung máy | R2 |
| A11 | Còn đủ màn và mã mật khẩu, OTP, 2 lớp | FR-003 | R8 |
| A12 | Giao diện "Sticker Pop × gà con", khác hẳn thiết kế màu cam | Lệch thiết kế | R9 |

## R1. Luồng hai bước, dữ liệu chờ chỉ nằm trong bộ nhớ

- **Decision**: `login/*` trả `requiresRegistration` → cất thông tin vào `pendingSignUpStore` (Zustand, **không persist**) → mở
  `auth/confirm-account`. Bấm "Tạo tài khoản" → `register/*` với đúng token đó. Thoát màn bằng bất kỳ cách nào → xóa store.
- Vào app ngay khi lưu token xong, không chờ hồ sơ. Tên hiện tạm lấy từ phản hồi; `(tabs)/_layout` tự tải hồ sơ.
- **Rationale**: US1.4 cấm lưu lại. Không truyền qua tham số route vì token sẽ nằm trong trạng thái điều hướng.
- **Hệ quả**: app bị hệ điều hành tắt giữa chừng thì làm lại từ đầu. Apple chỉ trả tên ở lần đầu, nên lần sau người dùng tự nhập tên.
- **Alternatives considered**: lưu AsyncStorage (trái US1.4); gộp vào một màn đăng nhập (khó xử lý nút quay lại Android).

## R2. Google: luôn cho chọn tài khoản

- **Decision**: Chuyển mã SDK từ nút sang `lib/auth/googleAuthentication.ts`. Gọi `signOut()` rồi `signIn()` để lần nào cũng hiện danh
  sách tài khoản. Bỏ Alert.
- **Rationale**: Đúng khung 2a; người dùng chung máy không vào nhầm tài khoản.
- **Alternatives considered**: đăng nhập lặng bằng tài khoản cũ (nhanh hơn một chạm, nhưng dễ vào nhầm).

## R3. Apple trên Android qua trình duyệt

- **Decision**: App tạo `state` và `nonce`, mở trang đăng nhập Apple bằng `Linking.openURL`. Máy chủ nhận `form_post` rồi chuyển về
  `soquy://auth/apple#…`. Tham số ở [contracts/auth-client.md](./contracts/auth-client.md#apple-trên-android).
- `app/+native-intent.ts` tách phần sau `#` trước khi router thấy, cất trong bộ nhớ, trả `/auth/apple`. Màn này so `state` rồi gọi tiếp
  `login/apple`.
- `state`, `nonce`, thời điểm tạo được lưu AsyncStorage **tối đa 10 phút và dùng một lần**, vì Android có thể tắt app khi người dùng
  đang ở trình duyệt. Đây không phải thông tin người dùng nên không trái US1.4.
- **Rationale**: Không thêm thư viện native. Apple bắt buộc `form_post` khi xin tên hoặc email. `soquy` đã có trong `AndroidManifest.xml`.
- **Rủi ro cần thử sớm trên máy thật**:
  1. Chrome có thể chặn chuyển hướng 302 sang `soquy://` khi không có thao tác chạm. Nếu bị, callback phải trả trang có nút
     "Mở Sổ Quỹ" (sửa backend).
  2. Chưa xác nhận `+native-intent` nhận được phần sau `#`. Nếu không, đọc bằng `expo-linking`.
- **Alternatives considered**: `expo-web-browser` (trải nghiệm tốt hơn nhưng là thư viện native mới, phải hỏi);
  WebView (không nên, người dùng phải nhập mật khẩu Apple trong app).

## R4. Giữ phiên khi mạng chập chờn

- **Decision**: Chỉ xóa phiên khi `refresh-token` trả **4xx** (trừ 408, 429). Lỗi mạng, 408, 429, 5xx → giữ token, ném lỗi để màn cho
  thử lại.
- Trước khi lưu cặp token mới, kiểm refresh token trong máy vẫn là cái vừa gửi. Nếu đã đăng xuất thì bỏ kết quả.
- Mỗi yêu cầu chỉ làm mới và gửi lại **một lần**; vẫn 401 thì trả lỗi, tránh vòng lặp.
- Danh sách công khai còn: `login/google`, `login/apple`, `register/google`, `register/apple`, `refresh-token`, `logout`.
- **Rationale**: FR-011. Backend đã chịu được việc gửi lại token cũ, nhưng app hiện đăng xuất trước khi kịp gửi lại.

## R5. Nơi lưu token

- **Decision**: Giữ AsyncStorage, đặt `android:allowBackup="false"` (sửa tay manifest và `android.allowBackup` trong `app.config.ts`).
- **Rationale**: Đủ để mỗi máy một phiên, không thêm thư viện.
- **Đề xuất**: chuyển sang `expo-secure-store` trước khi phát hành, vì phiên dài tới 10 năm. Đây là thư viện native nên cần Vân đồng ý.

## R6. Hiển thị tên và email

- **Decision**: Không bao giờ hiện `username`. Thiếu tên thì dùng email, rồi "Khách".
- Email: Apple với địa chỉ `@privaterelay.appleid.com` hoặc rỗng → "Email được Apple ẩn"; Google rỗng → ẩn dòng. Hàm thuần ở
  `lib/format/accountEmail.ts`.

## R7. Lỗi hiển thị tại chỗ

- **Decision**: Lỗi hiện trong khối đỏ trên màn, không Toast hay Alert. Hủy thì không hiện gì. Bảng lỗi ở
  [contracts/auth-client.md](./contracts/auth-client.md#xử-lý-lỗi).
- `resolveErrorMessage` xét mã 1025 **trước** nhánh 5xx.

## R8. Xóa hẳn mã mật khẩu

- **Decision**: Theo quyết định của Vân ngày 2027-01-01 (backend R7). Danh sách tệp ở [plan.md](./plan.md#tệp-bị-xóa).
- **Hệ quả**: Expo Go không đăng nhập được nữa, chỉ xem được màn trước đăng nhập. `CLAUDE.md` phải đổi lệnh hằng ngày sang
  development build.

## R9. Chuyển cả app sang giao diện màu cam

- **Decision**: Đổi **giá trị** token ở `design/palettes.ts`, `design/tokens.ts`, `theme/controls.ts` cho cả app; chỉ dựng lại bố cục các
  màn thuộc TK-01. Chữ: Unbounded (tiêu đề) và Be Vietnam Pro (thân), qua `@expo-google-fonts/unbounded` và
  `@expo-google-fonts/be-vietnam-pro`, đều có bản 0.4.1.
- **Rationale**: Sau khi xóa mật khẩu, các màn cũ còn lại (trang chủ, hồ sơ, thông tin chung, cổng điều khoản) đều nằm ngay sau đăng
  nhập. Giữ hai phong cách song song sẽ phải làm hai lần.
- **Tương phản**: cam `#FF7A00` không đủ tương phản làm chữ trên nền trắng. 27 chỗ đang dùng `brand.primary` làm màu chữ hoặc icon phải
  chuyển sang `brand.link` (`#B84300`). Chữ trên nền cam dùng mực `#1F1206`.
- Hai gói chữ không phải thư viện native. Fontsource ghi Unbounded có bộ chữ tiếng Việt; vẫn cần nhìn trên máy thật với "Ể", "Ự", "Ỡ".
- **Alternatives considered**: chỉ làm cam ở màn đăng nhập (vào app là đổi phong cách đột ngột); thêm bảng màu thứ hai (phải dọn sau).

## R10. Phiên bản điều khoản

- **Vấn đề**: App gửi hằng `LEGAL_VERSION` đóng cứng trong bản cài. Khi điều khoản đổi, **bản app cũ không đăng ký được** (409 / 3131)
  cho tới khi cập nhật.
- **Decision**: Dùng `legalVersion` mà backend trả trong phản hồi `login/*`, giữ trong `PendingSignUp` rồi gửi lại ở `register/*`. Máy chủ
  cũ không trả thì dùng hằng. Gặp 3131 → gọi lại `login/*` với cùng token để lấy phiên bản mới, **bỏ dấu đồng ý**, hỏi lại.
  Không cần `GET /api/Legal/version` như dự tính ban đầu.
- **Alternatives considered**: cho máy chủ tự ghi bản hiện hành bất kể app gửi gì (ghi nhận người dùng đồng ý bản họ chưa chắc đã đọc).

## R11. Link mời (US3)

- **Decision**: Chưa viết mã. Hợp đồng xem trước đã có nhưng API chờ Q-01 và TV-01, và chưa có API tham gia quỹ. Nơi đến sau đăng nhập
  gom vào một hàm `enterApp()` để TV-01 chỉ sửa một chỗ.
- Năm khung link mời ghi ở [contracts/ui-screens.md](./contracts/ui-screens.md) để dùng khi mở chặn.

## Khác biệt giữa thiết kế và phạm vi

| Thiết kế | Xử lý |
|---|---|
| Khung 2a, 2b (bảng của Google, Apple) | Do nhà cung cấp hiện, không dựng |
| Trang chủ có "Tổng số dư 0 đ" và nút "Tạo quỹ" | Thuộc Q-01. TK-01 chỉ có lời chào, hình và chữ trạng thái trống |
| Nhãn "Đăng nhập bằng Google" ở Cá nhân | Cần `loginProviders` từ `GET /User`. Thiếu thì ẩn nhãn |
| Thông báo "Cùng email nên Apple vào chung tài khoản này" | Không có trong spec và máy chủ không báo vừa nối. Không làm |
| Các dòng ngân hàng, cài đặt khác ở Cá nhân | Thuộc TK-04 và tính năng khác. Không thêm dòng chưa dùng được |
| "Điều khoản sử dụng", "Chính sách quyền riêng tư" | Đổi nhãn trong app theo thiết kế và spec |
