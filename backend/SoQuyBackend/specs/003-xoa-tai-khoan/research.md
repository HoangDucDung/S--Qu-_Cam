# Research: TK-05 Xóa tài khoản (backend)

**Ngày**: 2027-01-01 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

## Hiện trạng so với spec

Đọc từ mã nguồn, chưa chạy thử. Business API đã có `DELETE /api/User` (`UserService.DeleteAccountAsync`): trong một transaction xóa
`RefreshTokens` và `AspNetUsers`, sau đó thu hồi quyền Apple nếu app gửi mã, rồi xóa tệp ảnh.

| # | Hiện trạng | Vi phạm | Xử lý |
|---|---|---|---|
| H1 | Gọi là xóa ngay, không lấy lại được | FR-011, FR-012, US4 | R1 |
| H2 | Chỉ cần access token (hạn 100 giờ), không xác nhận lại danh tính | FR-004 | R2 |
| H3 | Không có trang web | FR-002, US5 | R4 |
| H4 | Chỉ thu hồi Apple, chỉ khi app iOS gửi mã, và luôn dùng `ClientIds` đầu tiên. Google không có gì | FR-018 | R3 |
| H5 | Thu hồi Apple chạy một lần, lỗi thì bỏ | FR-015, FR-018 | R5 |
| H6 | Không gửi email nào. `EmailLayout` chỉ dựng được email mã xác thực | FR-014 | R8 |
| H7 | Đăng xuất mọi máy chỉ là hệ quả của việc xóa dòng; không có hàm thu hồi mọi phiên | FR-006 | R1 |
| H8 | Chưa biết tới quỹ. 001 thêm bước tạm: quỹ chỉ có mình thì xóa theo, còn người khác có tài khoản thì từ chối (409 / 3138) | FR-007 – FR-010 | R6, R10 |
| H9 | Đăng nhập không có khái niệm "đang chờ xóa" | FR-012, US4.1 | R1 |
| H10 | Dự án chưa có tác vụ nền nào | FR-011 | R5 |
| H11 | `GenerateExtentions.Now` là giờ **địa phương**, dù chú thích ghi UTC | Lệch ngày xóa khi máy chủ đổi múi giờ | R5 |

Giữ lại: thứ tự "commit DB trước, việc bên ngoài sau", `IFileStorage.DeleteOwnerAsync`, lớp kiểm ID token dùng chung, phiên `sid`.

## R1. Thời gian chờ: tài khoản không có phiên nào

- **Decision**: Ghi nhận yêu cầu = thêm một dòng `AccountDeletionRequests` trạng thái `Pending` và thu hồi mọi phiên, trong một transaction.
  Trong 14 ngày chờ:
  - `login/*` và `register/*` **không cấp token**; trả 200 kèm `pendingDeletion` (lúc gửi, ngày xóa hẳn).
  - Chọn giữ tài khoản → app gọi `cancel-deletion/google` hoặc `/apple`, gửi lại **chính ID token đó**; máy chủ hủy yêu cầu rồi cấp token.
  - Chọn để tiếp tục → không gọi gì, nên ngày xóa không thể thay đổi.
- Kiểm phiên (`AccountStatusChecker`) coi tài khoản có yêu cầu `Pending` là không còn phiên, gộp vào truy vấn đang chạy. Nhờ vậy một
  lượt làm mới token chạy đúng lúc ghi nhận yêu cầu cũng không để sót phiên. `refresh-token` cũng kiểm trước khi cấp cặp mới.
- **Rationale**: Cùng kiểu hai bước với [TK-01 R1](../002-dang-ky-dang-nhap/research.md). Không ai dùng được tài khoản đang chờ xóa, nên
  không phải chặn từng endpoint. "Chỉ đăng nhập thôi thì không hủy" đúng ngay từ cấu trúc.
- **Hệ quả**: Dừng lâu ở màn lựa chọn thì ID token hết hạn → 401 / 1002, đăng nhập lại.
- Hủy được chừng nào yêu cầu còn `Pending`, kể cả khi đã quá ngày vài phút mà tác vụ nền chưa chạy. Hủy và xóa hẳn cùng đổi trạng thái
  bằng một `UPDATE … WHERE Status = Pending`, nên chỉ một bên thắng.
- **Alternatives considered**:
  - Cấp phiên giới hạn chỉ gọi được vài endpoint: phải đánh dấu mọi endpoint và xử lý 403 ở mọi màn, kể cả tính năng viết sau.
  - Cột trạng thái trên `AspNetUsers`: không lưu được lịch sử, và trộn với khóa tài khoản do vi phạm.

## R2. Xác nhận lại danh tính bằng mã ủy quyền

- **Decision**: App hoặc trang web cho người dùng đăng nhập lại với Google / Apple và gửi **mã ủy quyền dùng một lần** (`code`). Máy chủ
  đổi mã lấy ID token (kiểm bằng lớp có sẵn) và token thu hồi. `(provider, sub)` phải thuộc đúng tài khoản. Đạt thì cấp
  `verificationToken` ngẫu nhiên 256 bit, hạn 30 phút; DB chỉ lưu bản băm SHA-256. Bước xác nhận cuối gửi kèm token này.
- **Rationale**: Một mã vừa chứng minh danh tính vừa cho thứ cần để ngắt quyền sau 14 ngày (R3). Mã Apple dùng một lần và hết hạn sau 5
  phút [S3], nên phải đổi ngay, không chờ người dùng xử lý xong các quỹ. Cùng một cơ chế cho app và web.
- Chỉ khớp theo `sub`, **không** nối theo email như khi đăng nhập: xóa tài khoản phải chặt hơn.
- Sai mã, khác tài khoản đang đăng nhập, hoặc không có tài khoản nào → cùng một lỗi 422 / 3139 (US5.2). Dùng 422 vì 401 làm app tự làm
  mới token.
- Không kết nối được Google / Apple, hoặc máy chủ thiếu khóa bí mật → 503 / 1025, không lưu gì.
- **Giới hạn chấp nhận**: Google có thể trả mã mà không hỏi lại mật khẩu nếu máy đang đăng nhập sẵn. App phải đăng xuất SDK Google trước để
  bảng chọn tài khoản hiện ra. 14 ngày chờ và email báo là lớp đỡ thứ hai.
- **Alternatives considered**: gửi lại ID token như TK-01 (không thu hồi được quyền); dùng phiên đăng nhập thường cho trang web (trang
  công khai sẽ giữ token dùng được toàn bộ API); mã OTP qua email (tài khoản có thể không có email, và TK-01 đã bỏ OTP).

## R3. Ngắt quyền Google và Apple khi xóa hẳn

- **Decision**: Giữ refresh token nhận được ở R2, mã hóa AES-256-GCM bằng khóa ở `AccountDeletionConfig:EncryptionKey`. Khi xóa hẳn, tác vụ
  nền gọi endpoint thu hồi rồi xóa token. Hủy yêu cầu thì xóa token ngay.
- Apple: `auth/token` rồi `auth/revoke`, với **đúng `client_id`** đã dùng khi cấp mã [S2]. iOS dùng bundle ID, Android và web dùng Services ID;
  `client_id` lưu cùng token. Apple trả 200 cả khi token đã mất hiệu lực, nên gọi lại an toàn.
- Google: `oauth2.googleapis.com/token` rồi `/revoke`, nhận cả access token lẫn refresh token [S5]. Cần thêm `ClientSecret` của web client.
- **Tài khoản nối cả hai nhà cung cấp**: xác nhận bằng một bên là đủ để xóa. Màn hình mời đăng nhập thêm bên còn lại để ngắt luôn; bỏ qua
  thì kết quả và email hướng dẫn tự ngắt ở trang cài đặt của bên đó. Apple cũng chỉ ra cách này khi không có token [S1].
- Google không trả refresh token → xử lý như trên. Android cần `forceCodeForRefreshToken`; **iOS chưa kiểm chứng** khi người dùng đã cấp
  quyền từ trước, phải thử sớm (kịch bản 3 của [quickstart.md](./quickstart.md)).
- **Rationale**: FR-018 ghi "khi xóa hẳn", lúc không còn người dùng ở đó. Bắt buộc xác nhận bằng cả hai bên sẽ chặn người đã mất một trong
  hai tài khoản.
- **Alternatives considered**:
  - Lưu refresh token từ lúc đăng nhập: luôn ngắt được cả hai, nhưng phải giữ khóa dài hạn của mọi người dùng chỉ để phòng khi họ xóa, và
    phải đổi hợp đồng TK-01. Đáng xem lại nếu muốn FR-018 đúng tuyệt đối.
  - Thu hồi ngay lúc gửi yêu cầu: đăng nhập lại để xem hoặc hủy sẽ cấp quyền mới, tới lúc xóa hẳn lại còn quyền.
  - ASP.NET Data Protection: dự án chưa cấu hình nơi lưu khóa; khóa nằm trong container sẽ mất khi dựng lại và không giải mã được token của 14
    ngày trước.

## R4. Trang web công khai

- **Decision**: Business API phục vụ `GET /account-deletion?lang=vi|en`: HTML và một tệp JS nhúng trong Application, như văn bản pháp lý. Trang
  dùng Google Identity Services và Sign in with Apple JS dạng popup, rồi gọi các endpoint `AccountDeletionWeb` với `verificationToken`. Logic dùng
  chung một service với app.
- Google: `redirect_uri` khi đổi mã là **origin của trang** [S6]. Apple: địa chỉ trang, đăng ký ở Services ID; không nhận `localhost` hay địa chỉ IP [S3].
- Trang không đặt cookie, không lưu token vào trình duyệt, có CSP chỉ cho nguồn của trang, Google và Apple, và cấm nhúng khung.
- Trang chỉ **gửi yêu cầu**. Hủy thì đăng nhập lại trong ứng dụng (FR-012).
- **Rationale**: Google Play yêu cầu link web mở được, có tên ứng dụng hoặc nhà phát triển và đường gửi yêu cầu dễ thấy, kể cả khi trong app đã
  có [S7]. Không thêm hệ thống triển khai mới.
- **Alternatives considered**: biểu mẫu gửi email cho hỗ trợ (không xác nhận được danh tính, phải làm tay); web tách riêng (thêm một dự án chỉ
  cho một trang).

## R5. Xóa hẳn bằng tác vụ nền

- **Decision**: `BackgroundService` trong Business API, mỗi phút hỏi "yêu cầu nào tới giờ" theo index `(Status, NextAttemptAt)`. Nhận việc bằng một
  `UPDATE` đặt `LeaseUntil`, nên chạy nhiều bản vẫn an toàn. Hai giai đoạn:
  1. **Dữ liệu**, một transaction: `Pending → DataDeleted`, xử lý quỹ, gỡ thành viên, xóa tài khoản.
  2. **Việc bên ngoài**, mỗi việc lặp lại được: gửi email, ngắt quyền, xóa tệp. Xong hết → xóa mọi dữ liệu giữ tạm, `Completed`.
- Lỗi thì thử lại sau 1 phút, 5 phút, 30 phút, 2 giờ, rồi mỗi 6 giờ. Tới ngày 20 kể từ lúc gửi: dừng giai đoạn 2, xóa dữ liệu giữ tạm,
  `Completed` kèm `FailedSteps` và `LogError`. Yêu cầu quá hạn 24 giờ mà còn `Pending` cũng `LogError`, để người vận hành xử lý trước ngày 20.
- Email hoàn tất gửi **trước** khi ngắt quyền, chờ tối đa 24 giờ: email ẩn của Apple có thể ngừng chuyển tiếp sau khi ngắt (giả định).
- Mọi mốc dùng `DateTime.UtcNow` qua `Clock` (H11). Ngày xóa = lúc gửi + 14 × 24 giờ.
- **Rationale**: Email và token phải sống qua lúc dòng tài khoản biến mất, nhưng không được sót lại (SC-006). Cột tạm mã hóa và trạng thái
  `DataDeleted` làm đúng việc đó, kể cả khi máy chủ tắt giữa chừng.
- **Alternatives considered**: Hangfire / Quartz (thêm gói và bảng cho một việc); `EVENT` của MySQL (không gọi được Google / Apple); cron bên ngoài
  (thêm thứ phải cấu hình và canh); gọi bên ngoài trong transaction (giữ khóa khi chờ mạng, rollback không gỡ được email đã gửi).

## R6. Quỹ của người xóa

Mô hình lấy từ [001/data-model.md](../001-tao-sua-quy/data-model.md), quy tắc khóa từ [001/fund-domain.md](../001-tao-sua-quy/contracts/fund-domain.md).

- **Decision**:
  - Mỗi quỹ đang là chủ được xếp loại: có thành viên khác **có tài khoản và không đang chờ xóa** → phải chuyển; không có → xóa theo.
  - Bước xác nhận gửi đủ quyết định cho **mọi** quỹ: danh sách chuyển (quỹ, thành viên) và danh sách quỹ đồng ý xóa. Máy chủ xếp loại lại
    dưới khóa; lệch bất cứ chỗ nào → 409 / 3141, không đổi gì, app tải lại.
  - Chuyển quyền (`Funds.OwnerUserId`) ngay trong transaction ghi nhận yêu cầu, kèm dòng `FundAuditLogs` `OwnerTransferred`.
- **Khóa**: `Funds` theo `Id`, rồi `AspNetUsers` (người xóa và mọi người được chọn) theo `Id`, mức cô lập `ReadCommitted`. Sau khi khóa, đọc lại tập quỹ;
  có quỹ vừa được chuyển tới → 3141. Khóa cả hai tài khoản để hai chủ quỹ không thể cùng lúc chọn nhau rồi cùng bị xóa. Khóa `Funds` trước vì
  TV-01 thêm thành viên cũng khóa quỹ trước rồi mới chạm tài khoản qua khóa ngoại.
- **Xếp loại lại lúc xóa hẳn**: A đang chờ xóa nên không được tính khi B (chủ quỹ) gửi yêu cầu; sau đó A hủy, quỹ của B lại có người dùng. Khi B bị
  xóa hẳn, quỹ **không bị xóa** mà chuyển cho thành viên có tài khoản vào quỹ sớm nhất, có nhật ký và thông báo. **Spec chưa nói trường hợp này.**
- **Link mời**: không thêm cột. Quỹ có chủ đang chờ xóa thì link mời không dùng được; hủy là tự dùng lại được. Viết ở TV-01, ràng buộc ở
  [deletion-integration.md](./contracts/deletion-integration.md).
- **Nhắc tiền (FR-005)**: số dư cần bàn giao đọc từ `Funds.Balance`. Khoản đóng còn thiếu chưa có bảng nào; trường trong API trả mảng rỗng tới khi có THU-02.
- **Alternatives considered**: tự chọn chủ mới ngay từ đầu (trái 5A); đánh dấu quỹ "chờ xóa" bằng cột riêng (phải giữ khớp khi hủy, và 001 đã chốt
  không thêm cột); `Serializable` (001 R4 đã loại vì deadlock).

## R7. Báo cho chủ quỹ mới trong ứng dụng

- **Decision**: Bảng `FundOwnerTransfers` (thực thể "Chuyển quyền chủ quỹ" của spec) có `SeenAt`, và hai endpoint: lấy thông báo chưa xem, đánh dấu
  đã xem. App gọi khi mở danh sách quỹ.
- **Rationale**: FR-008 bắt buộc báo, nhưng trung tâm thông báo (TB-01) chưa có và 001 không có bảng thông báo. Nhật ký quỹ không biết ai đã xem.
- TB-01 sau này đọc từ bảng này hoặc thay nó.
- **Alternatives considered**: bảng thông báo chung (phải đoán thiết kế TB-01); thông báo đẩy (chưa có hạ tầng); chờ TB-01 (người ta bất ngờ thành
  chủ quỹ).

## R8. Email

- **Decision**: Tác vụ nền gửi cả hai email, không gửi trong request. Email 1 (ghi nhận): ngày xóa hẳn theo giờ Việt Nam, cách hủy, tên được giữ
  trong quỹ, việc cần làm nếu không phải bạn gửi. Email 2 (xóa xong): xác nhận, và hướng dẫn tự ngắt quyền nếu còn.
- `EmailLayout` thêm khung thông báo không có ô mã. Nội dung tiếng Việt như khung đang có.
- Tài khoản không có email → bỏ qua, màn hình đã hiện đủ (theo Assumptions).
- **Rationale**: SMTP chậm tới 10 giây và có thể lỗi; yêu cầu đã ghi nhận không được hỏng vì email. Phần thử lại có sẵn ở R5.
- **Dữ liệu ở bên cung cấp dịch vụ (FR-015)**: hộp thư Gmail của dự án có thể giữ bản sao thư đã gửi, gồm địa chỉ người nhận. Email **không ghi họ
  tên**, và hộp thư phải đặt tự xóa thư đã gửi. Đây là việc vận hành, mã nguồn không làm thay được.

## R9. Cái gì còn lại sau khi xóa hẳn

- **Decision**: Còn đúng `FundMembers.DisplayName`, `AccountDeletedAt` và những dòng trỏ tới `FundMembers.Id`. Dòng `AccountDeletionRequests` giữ lại để
  chứng minh đúng hạn (SC-003), nhưng `UserId` và dữ liệu tạm về `NULL`, kể cả ở các yêu cầu cũ đã hủy.
- Log của tính năng này ghi mã yêu cầu, không ghi `UserId`, email hoặc đường dẫn tệp có chứa `UserId`.
- **Ngoài tầm mã nguồn**: bản sao lưu DB và log Elasticsearch có thể còn `UserId` hoặc email đã che. Đề xuất giữ tối đa 30 ngày và ghi vào chính
  sách quyền riêng tư; cần người phụ trách quyết.
- **Alternatives considered**: xóa luôn dòng yêu cầu (không chứng minh được SC-003); giữ `UserId` "vì chỉ là mã" (vẫn là dữ liệu gắn với một người).

## R10. Bỏ API xóa ngay và bước tạm của 001

- **Decision**: Xóa hẳn `DELETE /api/User`, `GET /api/User/apple-status` và `UserService.DeleteAccountAsync`. Bước tạm của 001 được thay như sau:

  | Bước tạm ở 001 | Trong 003 |
  |---|---|
  | 1. Khóa mọi quỹ của người đó | Giữ, dùng ở cả lúc ghi nhận yêu cầu và lúc xóa hẳn |
  | 2. Còn người khác có tài khoản → 409 / 3138 | **Bỏ.** Người dùng chọn chủ quỹ mới lúc ghi nhận yêu cầu. Mã 3138 không dùng nữa, không cấp lại số |
  | 3. `DisplayName` = `FullName`, `UserId` = `null`, `AccountDeletedAt` | Giữ nguyên, chuyển sang lúc xóa hẳn |
  | 4. Xóa cứng mọi quỹ còn là chủ, gồm quỹ đã xóa mềm | Giữ, chuyển sang lúc xóa hẳn, sau khi xếp loại lại (R6) |
  | 5. Xóa tài khoản, xóa ảnh sau commit | Giữ trong transaction xóa hẳn; phần ảnh thành việc thử lại được (R5) |

- Các bước 1, 3, 4, 5 nằm ở `AccountDeletionRepository`, nên 003 tách lại hàm đó chứ không viết bản thứ hai. **Làm 001 trước.**
- **Rationale**: Còn endpoint đó là còn đường xóa ngay không cần xác nhận, trái FR-004 và FR-011. App chưa phát hành nên bỏ lúc này rẻ nhất.
- **Alternatives considered**: giữ đường dẫn, đổi ý nghĩa thành "ghi nhận yêu cầu" (app cũ sẽ báo "đã xóa" trong khi chưa).

## Nguồn bên ngoài

Kiểm ngày 2027-01-01.

| # | Nguồn | Dùng cho |
|---|---|---|
| S1 | [Apple TN3194](https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple) | Đổi mã, lưu token, thu hồi; không có token thì vẫn phải xóa và hướng dẫn tự ngắt |
| S2 | [Apple: Token revocation](https://developer.apple.com/documentation/signinwithapplerestapi/revoke-tokens) | `client_id` phải khớp; 200 khi token đã mất hiệu lực |
| S3 | [Apple: Sign in with Apple trên web](https://developer.apple.com/documentation/signinwithapple/configuring-your-webpage-for-sign-in-with-apple) | Mã dùng một lần, hết hạn sau 5 phút; không nhận `localhost` |
| S4 | [Apple: Offering account deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/) | Xóa từ trong app; được mất thời gian nhưng phải báo bao lâu và xác nhận khi xong; được xác nhận danh tính |
| S5 | [Google: OAuth 2.0 web server](https://developers.google.com/identity/protocols/oauth2/web-server) | Đổi mã, thu hồi, `prompt=consent` để có refresh token mới |
| S6 | [Google: code model](https://developers.google.com/identity/oauth2/web/guides/use-code-model) | Popup: `redirect_uri` là origin của trang |
| S7 | [Google Play: account deletion](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) | Đường xóa trong app **và** link web; nói rõ dữ liệu giữ lại |
| S8 | [Google: refresh token hết hạn](https://developers.google.com/identity/protocols/oauth2) | Chế độ "Testing" hết hạn sau 7 ngày, trừ khi chỉ xin tên, email, hồ sơ |
| S9 | [Google: iOS offline access](https://developers.google.com/identity/sign-in/ios/offline-access), [thư viện RN](https://react-native-google-signin.github.io/docs/original) | `serverAuthCode`, `offlineAccess`; `forceCodeForRefreshToken` chỉ cho Android |
| S10 | [Luật Việt An về Nghị định 356/2025](https://luatvietan.vn/diem-moi-cua-nghi-dinh-356-2025-so-voi-nghi-dinh-13-2023-ve-huong-dan-bao-ve-du-lieu-ca-nhan.html) | Xóa trong 20 ngày; 30 ngày khi có bên xử lý hoặc bên thứ ba |

**Chưa kiểm chứng, ghi là giả định**: nguyên văn Nghị định 356/2025 (trang văn bản gốc không mở được, chỉ đọc được bài tóm tắt); email ẩn của Apple
ngừng chuyển tiếp ngay khi thu hồi; Google trên iOS luôn trả refresh token.

## Việc phát hiện thêm, ngoài phạm vi

- `.specify/memory/constitution.md` còn là mẫu trống.
- `privacy.*.html` là bản nháp, ghi "xoá hẳn dữ liệu" và còn nhắc mật khẩu. Phải viết lại theo bảng "Dữ liệu sau khi xóa" và đổi phiên bản trước khi
  phát hành.
- Apple khuyên nhận thông báo máy chủ tới máy chủ khi người dùng tự ngắt quyền [S4]. Spec không nhắc; nên là tính năng riêng.
- `Nlog.config` còn tên của dự án khác (`digitalmarket`).
