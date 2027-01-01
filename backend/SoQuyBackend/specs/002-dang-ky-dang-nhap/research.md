# Research: TK-01 Đăng ký, đăng nhập (backend)

**Ngày**: 2027-01-01 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

## Hiện trạng so với spec

Đọc từ mã nguồn, chưa chạy thử.

| # | Hiện trạng | Vi phạm | Xử lý |
|---|---|---|---|
| H1 | `AuthService.LoginGoogleAsync` / `LoginAppleAsync` tự tạo tài khoản ở lần đầu nhưng không đặt tên tạm, không báo tài khoản mới | FR-004, FR-010 | R1 |
| H2 | Tìm tài khoản theo email, không theo `sub`. Đổi email ở Google là thành tài khoản khác | Edge case đổi email, SC-004 | R2 |
| H3 | Không kiểm `email_verified`; `CreateDataUser` luôn đặt `EmailConfirmed = true` cho Google và Apple | FR-009, edge case email chưa xác minh | R2 |
| H4 | `GoogleService` không kiểm `aud`. ID token cấp cho ứng dụng **khác** vẫn đăng nhập được vào Sổ Quỹ | Lỗ hổng chiếm tài khoản | R3 |
| H5 | Google / Apple lỗi mạng → `HttpRequestException` → 500 | Edge case sự cố | R3 |
| H6 | Apple chỉ có trên iOS | FR-001 | R4 |
| H7 | Tạo user, gắn đăng nhập, gắn role là các lần lưu rời; kết quả `AddLoginAsync` bị bỏ qua | Edge case bấm nhiều lần | R5 |
| H8 | Dùng lại refresh token cũ → thu hồi phiên ở **mọi máy**, kể cả khi token cũ do máy đã đăng xuất gửi | FR-012, FR-013 | R6 |
| H9 | Refresh token hết hạn sau 30 ngày không dùng | FR-011 | R6 |
| H10 | Đăng xuất xong, access token vẫn dùng được tới 100 giờ (`ExpiresTime` = 360000) | US4.1, FR-016 | R6 |
| H11 | `[AllowAnonymous]` ở cấp class `AuthController` vô hiệu hóa `[Authorize]` của mọi action bên trong | FR-016, `controllers-api.md` | R8 |
| H12 | Lưu ảnh đại diện Google, cập nhật mỗi lần đăng nhập | FR-008 | R9 |

## R1. Một bước: đăng nhập là tạo tài khoản khi chưa có

**Cập nhật 2027-01-01 (lần 2)**: spec bỏ bước xác nhận sau Google và Apple (US1.2, FR-010). Quyết định hai bước cũ
(`requiresRegistration` rồi `register/*`) bị thay.

- **Decision**: `login/google` và `login/apple` tạo tài khoản ngay khi không tìm thấy theo R2, trong cùng yêu cầu. Phản hồi luôn có
  token và thêm cờ `isNewAccount`. Xóa `register/google`, `register/apple`.
- Tên: tên Google, hoặc `fullName` app gửi kèm ở `login/apple` (Apple chỉ đưa tên cho app ở lần cấp quyền đầu, không có trong token).
  Bỏ dấu cách hai đầu, cắt còn 50 ký tự; rỗng → "Thành viên mới" (FR-004). Chỉ dùng khi tạo, không ghi đè tài khoản đã có.
- Điều khoản: ghi `LegalConstants.CurrentVersion` và giờ máy chủ (FR-007). App không gửi phiên bản.
- **Rationale**: Người dùng đồng ý bằng cách bấm tiếp tục ở màn đăng nhập (FR-006). Hai link trên màn đó mở trang `Legal/*` của chính
  máy chủ, nên bản họ thấy luôn là bản hiện hành, không cần app gửi phiên bản hay xử lý 3131 lúc tạo tài khoản. US1.3 vẫn đạt: hủy ở
  Google / Apple thì app không có token để gọi máy chủ.
- **Hệ quả**:
  - App đặt tên "Thành viên mới" khi nhà cung cấp không có tên, hoặc khi người dùng Apple đã cấp quyền trước đó (app không còn nhận tên).
    Đổi tên thuộc TK-03.
  - Yêu cầu tạo bị trùng (R5) đăng nhập vào tài khoản vừa tạo với `isNewAccount = false`; chỉ yêu cầu thắng trả `true`.
- **Alternatives considered**:
  - Giữ `register/*`, app tự gọi ngay sau `requiresRegistration`: hai lượt gọi, hai mã nguồn cho một việc, vẫn phải giữ 3131.
  - App gửi `acceptedLegalVersion` ở `login/*`: thêm lỗi 3131 cho app cài sẵn bản cũ mà không lợi hơn, vì nội dung luôn lấy từ máy chủ.

## R2. Quy tắc tìm và nối tài khoản

- **Decision**: theo thứ tự, ở `login/*`:
  1. Khớp `(nhà cung cấp, sub)` trong `AspNetUserLogins` → vào tài khoản đó, bỏ qua email.
  2. Token có email **đã xác minh**, khớp tài khoản có `EmailConfirmed = true` và tài khoản đó **chưa có** cách đăng nhập của
     cùng nhà cung cấp → nối thêm cách đăng nhập, vào tài khoản đó.
  3. Còn lại → người mới.
- Tài khoản mới chỉ lưu email khi email đã xác minh và chưa thuộc tài khoản khác. Còn lại `Email = null`.
- `UserName` của tài khoản mới là `Id` (dạng `N`), không lấy từ email.
- Nếu email đã xác minh đang nằm ở tài khoản mật khẩu **chưa xác thực**: gỡ email khỏi tài khoản đó rồi gán cho tài khoản mới.
- **Rationale**: `sub` không đổi khi người dùng đổi email. Điều kiện `EmailConfirmed` chặn kiểu chiếm trước: kẻ xấu đăng ký mật
  khẩu bằng email nạn nhân, chờ nạn nhân đăng nhập Google để được nối vào. Điều kiện "chưa có cùng nhà cung cấp" chặn người
  được cấp lại một địa chỉ email cũ.
- **Hệ quả**: Identity `RequireUniqueEmail = true` bắt buộc có email → đổi thành `false`, thay bằng UNIQUE trên
  `NormalizedEmail` (MySQL cho nhiều `NULL`).
- **Rủi ro chấp nhận**: email đã lưu không tự đổi theo Google / Apple. Đổi email thuộc TK-03.
- **Alternatives considered**: từ chối người có email chưa xác minh (trái spec: người ẩn email vẫn tạo được tài khoản);
  hỏi người dùng trước khi nối (FR-009 yêu cầu vào thẳng).

## R3. Kiểm ID token tại máy chủ, chung cho Google và Apple

- **Decision**: Tách phần kiểm JWT bằng khóa công khai từ `AppleService` thành lớp chung trong `Project.SoQuy.Integration`, dùng cho
  cả hai. Kiểm chữ ký, `iss`, `aud`, hạn. `GoogleConfig` thêm `KeysUrl`, `Issuers`, `ClientIds`; `ClientIds` rỗng → từ chối mọi token.
- Google chấp nhận `iss` là `https://accounts.google.com` hoặc `accounts.google.com`; `aud` là **web client ID** mà app truyền vào
  `webClientId`.
- Không tải được khóa: dùng khóa đã lưu nếu có đúng `kid`; không có thì trả **503 / 1025**. Thời gian chờ tối đa 10 giây.
- **Rationale**: Bịt H4. `tokeninfo` của Google dành cho gỡ lỗi, có thể bị giới hạn, và đưa ID token lên URL nên dễ lọt vào log.
- **Alternatives considered**: giữ `tokeninfo`, chỉ thêm kiểm `aud` (ít sửa nhất, nhưng còn hai nhược điểm trên);
  gói `Google.Apis.Auth` (thêm phụ thuộc, khó giả lập mạng trong test).

## R4. Apple trên Android

- **Decision**: App mở trang đăng nhập Apple trong trình duyệt. Apple gửi kết quả (`form_post`) về `login/apple/callback`; máy chủ
  chuyển tiếp về app qua địa chỉ cố định trong cấu hình `AppleConfig:AppReturnUrl`. App gọi tiếp `login/apple` như iOS.
- **Rationale**: Apple bắt buộc `form_post` khi xin tên hoặc email, nên cần một địa chỉ máy chủ nhận. Địa chỉ trả về nằm trong
  cấu hình nên không thành open redirect. App khác có chặn được link `soquy://` cũng không dùng được ID token, vì
  `login/apple` đòi nonce gốc chỉ app đang đăng nhập có.
- **Việc ngoài mã nguồn**: tạo Services ID gom chung nhóm với App ID (để `sub` trùng giữa iOS và Android), đăng ký tên miền HTTPS,
  thêm Services ID vào `AppleConfig:ClientIds`. Apple không nhận `localhost`, nên máy phát triển cần tunnel HTTPS.
- **Lưu ý TK-05**: `AppleService.RevokeAsync` chỉ dùng `ClientIds` đầu tiên (iOS). Thu hồi quyền cấp qua Android sửa ở TK-05.
- **Alternatives considered**: chỉ làm Apple trên iOS (trái FR-001); Firebase Auth (thêm một hệ thống tài khoản thứ hai).

## R5. Chỉ một tài khoản dù bấm nhiều lần

- **Decision**: Tạo user, gắn đăng nhập và role trong một transaction. Trùng khóa (MySQL 1062) được `SoQuyDbContext.SaveChangesAsync`
  đổi thành `DuplicateKeyException` và xóa change tracker. Service rollback, chạy lại R2 một lần rồi đăng nhập vào tài khoản đã có.
- Yêu cầu thua đăng nhập vào tài khoản đã có, `isNewAccount = false`, không báo lỗi, **không** ghi đè tên hay điều khoản.
- **Rationale**: Ràng buộc DB là chốt duy nhất đúng khi nhiều yêu cầu chạy song song. Đặt ở DbContext vì Identity tự lưu, và
  Application không được tham chiếu EF Core.
- **Alternatives considered**: khóa trong bộ nhớ (hỏng khi chạy nhiều bản); idempotency key (thừa, `sub` đã là khóa tự nhiên).

## R6. Phiên theo từng máy

- **Decision**:
  - `RefreshTokens` thêm `SessionId` (giữ nguyên qua các lần làm mới) và `ReplacedByTokenId`. Access token mang claim `sid`.
  - Mỗi yêu cầu có token được kiểm phiên còn hiệu lực, gộp vào truy vấn trạng thái tài khoản đang chạy sẵn. Thiếu `sid` → 401,
    app tự làm mới và nhận token mới.
  - Đăng xuất thu hồi cả phiên của máy đó; không chạm phiên khác.
  - Dùng lại refresh token cũ: token kế nhiệm **chưa bị thay** → coi là mất phản hồi do mạng, thu hồi kế nhiệm và cấp cặp mới.
    Kế nhiệm **đã bị thay hoặc thu hồi** → thu hồi **riêng phiên đó**, 1013.
  - `RefreshTokenTime` = 315360000 (10 năm), tính lại mỗi lần làm mới.
- **Rationale**: Giải quyết H8, H9, H10. Mất mạng đúng lúc làm mới không còn làm người dùng bị đăng xuất.
- **Đánh đổi**: cặp token cũ bị lộ còn dùng được tới khi kế nhiệm được làm mới, tương đương lộ cặp hiện tại. Vẫn phát hiện được ở
  lần làm mới tiếp theo của máy thật.
- **Alternatives considered**: bảng `UserSessions` riêng (chỉ cần khi có BM-04, lúc đó thêm được từ `SessionId`);
  chỉ rút ngắn access token (đăng xuất vẫn có độ trễ); bỏ xoay vòng refresh token (mất khả năng phát hiện bị lộ).

## R7. Chỉ còn Google và Apple

- **Decision** (Vân chốt ngày 2027-01-01): **xóa hẳn** đăng nhập bằng mật khẩu ở cả máy chủ và app, không giữ cờ bật lại. Gồm đăng ký
  bằng email, đăng nhập mật khẩu, OTP xác thực email, 2 lớp, quên mật khẩu, đổi mật khẩu.
- Giữ lại: cột có sẵn của Identity (không sửa bảng), hạ tầng gửi email và khung email (TK-05 cần).
- **Rationale**: FR-001 và FR-003. Ít mã hơn, ít bề mặt tấn công hơn.
- **Hệ quả**: máy phát triển cũng phải cấu hình Google hoặc Apple mới đăng nhập được; Expo Go không đăng nhập được. Tài khoản mật khẩu
  cũ vào lại được bằng Google / Apple có cùng email đã xác minh.
- **Alternatives considered**: cờ tắt mở theo môi trường (đề xuất ban đầu, đã bỏ theo ý Vân).

## R8. Quyền truy cập

- **Decision**: Bỏ `[AllowAnonymous]` ở class `AuthController`, đặt trên từng action công khai. `logout` vẫn ẩn danh, vì người có
  refresh token phải đăng xuất được cả khi access token hết hạn. Thêm test quét mọi controller của Auth và Business: action ẩn
  danh phải nằm trong danh sách cho phép.
- **Rationale**: Test quét giữ FR-016 cho cả các endpoint quỹ viết sau này.
- **Alternatives considered**: `FallbackPolicy` toàn cục (chặn luôn ReDoc, `/media`, trang pháp lý).

## R9. Chỉ lấy tên và email

- **Decision**: Bỏ `Picture` khỏi model Google và luồng cập nhật ảnh khi đăng nhập. Ảnh người dùng tự tải không đổi. Ảnh Google đã
  lưu trước đó không tự xóa trong migration.
- **Rationale**: FR-008. Giao diện dùng chữ cái đầu của tên khi không có ảnh.

## R10. Xem trước lời mời (US3)

- **Decision**: Chốt hợp đồng ở [contracts/invitation-preview.md](./contracts/invitation-preview.md). **Phần mã phải chờ** bảng quỹ (Q-01) và
  bảng lời mời (TV-01), hiện chưa có. Không tạo bảng tạm.
- App giữ mã lời mời qua bước đăng nhập (FR-015). Máy chủ đăng nhập không cần biết lời mời.
- **Alternatives considered**: tạo sẵn bảng `Invitations` tối giản (phải đoán quy tắc hết hạn và số lượt dùng của TV-01).

## Việc phát hiện thêm, ngoài phạm vi

- `.specify/memory/constitution.md` còn là mẫu trống.
- Điều khoản và chính sách quyền riêng tư còn nhắc tới mật khẩu. Cần sửa nội dung và đổi phiên bản trước khi phát hành; nội dung
  pháp lý do người phụ trách duyệt.
