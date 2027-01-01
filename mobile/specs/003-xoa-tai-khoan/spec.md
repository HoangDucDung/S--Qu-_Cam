# Feature Specification: TK-05 Xóa tài khoản

**Feature**: 003-xoa-tai-khoan
**Created**: 2027-01-01
**Status**: Draft
**Input**: User description: "TK-05", cùng các lựa chọn của Vân ngày 2027-01-01: 5A (chọn chủ quỹ mới trong lúc xóa), 6B (giữ tên trong quỹ), 7A (chờ 14 ngày).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Xóa tài khoản của mình (Priority: P1)

Một người không dùng ứng dụng nữa. Họ vào mục Cá nhân, xem rõ thông tin nào mất và thông tin nào còn, xác nhận danh tính rồi gửi yêu cầu xóa mà không phải liên hệ ai.

**Why this priority**: Đây là quyền của người dùng, và là điều kiện để Apple và Google Play nhận ứng dụng.

**Independent Test**: Dùng một thành viên thường đã có giao dịch trong quỹ, xóa tài khoản và kiểm tra hồ sơ và cách đăng nhập đã mất, còn tên trong quỹ và số dư không đổi.

**Acceptance Scenarios**:

1. **Given** người dùng đang đăng nhập, **When** họ mở mục Cá nhân, **Then** họ thấy mục xóa tài khoản mà không phải tìm trong trang trợ giúp hay liên hệ hỗ trợ.
2. **Given** người dùng chọn xóa tài khoản, **When** màn hình giải thích mở ra, **Then** họ thấy thông tin nào bị xóa, rằng tên của họ vẫn còn trong các quỹ đã tham gia, ngày xóa hẳn và cách hủy.
3. **Given** người dùng đã đọc phần giải thích, **When** họ xác nhận danh tính bằng cách đăng nhập của mình và xác nhận lần cuối, **Then** yêu cầu xóa được ghi nhận và họ bị đăng xuất khỏi mọi máy.
4. **Given** người dùng xác nhận danh tính không thành công hoặc dừng giữa chừng, **When** họ quay lại ứng dụng, **Then** tài khoản và vai trò trong các quỹ không thay đổi.
5. **Given** đã đến ngày xóa hẳn, **When** việc xóa hoàn tất, **Then** hồ sơ và cách đăng nhập không còn trong hệ thống, và người dùng nhận email xác nhận nếu có email.

---

### User Story 2 - Chủ quỹ xóa tài khoản (Priority: P1)

Một chủ quỹ muốn xóa tài khoản. Ngay trong lúc xóa, họ chọn chủ quỹ mới cho từng quỹ để cả nhóm tiếp tục dùng. Quỹ không còn ai khác có tài khoản thì bị xóa theo.

**Why this priority**: Thiếu bước này, hoặc chủ quỹ không xóa được tài khoản, hoặc cả nhóm mất người quản lý quỹ.

**Independent Test**: Dùng một chủ quỹ có một quỹ nhiều người và một quỹ chỉ có mình, gửi yêu cầu xóa rồi kiểm tra từng quỹ.

**Acceptance Scenarios**:

1. **Given** người dùng là chủ một quỹ có người khác đã có tài khoản, **When** họ xóa tài khoản, **Then** họ phải chọn một trong những người đó làm chủ quỹ mới trước khi tiếp tục.
2. **Given** người dùng đã chọn chủ quỹ mới, **When** họ xác nhận yêu cầu xóa, **Then** người được chọn trở thành chủ quỹ ngay, được báo trong ứng dụng, và nhật ký quỹ ghi lại việc chuyển quyền.
3. **Given** người dùng là chủ một quỹ không còn ai khác có tài khoản, **When** họ xóa tài khoản, **Then** họ thấy tên quỹ và cảnh báo rằng quỹ cùng toàn bộ giao dịch sẽ bị xóa theo, và phải xác nhận riêng điều đó.
4. **Given** người dùng là chủ nhiều quỹ, **When** họ xóa tài khoản, **Then** họ xử lý từng quỹ trong cùng một luồng.

---

### User Story 3 - Cả nhóm vẫn có sổ đầy đủ (Priority: P1)

Sau khi một thành viên xóa tài khoản, những người còn lại vẫn xem được đủ các khoản thu chi với số dư đúng và biết khoản nào của ai. Ngoài tên trong quỹ, mọi thông tin khác của người đó không còn.

**Why this priority**: Sổ quỹ chỉ đáng tin khi lịch sử không thay đổi, kể cả khi có người rời đi.

**Independent Test**: Ghi lại số dư và danh sách giao dịch trước khi một thành viên xóa tài khoản, rồi so lại sau khi xóa hẳn.

**Acceptance Scenarios**:

1. **Given** một thành viên đã có khoản đóng và khoản chi, **When** tài khoản bị xóa hẳn, **Then** số tiền, ngày, hạng mục, số dư và tên người đó trong các khoản này giữ nguyên.
2. **Given** tài khoản của một thành viên đã bị xóa hẳn, **When** người khác xem danh sách thành viên, **Then** tên người đó có ghi chú "Đã xóa tài khoản" và không có email hoặc thông tin nào khác.
3. **Given** nhật ký quỹ có tên người đã xóa, **When** người khác xem nhật ký, **Then** các dòng nhật ký còn nguyên.

---

### User Story 4 - Đổi ý trong thời gian chờ (Priority: P2)

Người bấm nhầm hoặc đổi ý đăng nhập lại trong 14 ngày và hủy yêu cầu xóa.

**Why this priority**: Việc xóa không lấy lại được, nên cần một khoảng an toàn.

**Independent Test**: Gửi yêu cầu xóa, đăng nhập lại và hủy, rồi kiểm tra các quỹ.

**Acceptance Scenarios**:

1. **Given** yêu cầu xóa chưa đến ngày xóa hẳn, **When** người dùng đăng nhập lại, **Then** họ thấy ngày xóa hẳn và hai lựa chọn: giữ tài khoản, hoặc để yêu cầu xóa tiếp tục.
2. **Given** người dùng chọn giữ tài khoản, **When** yêu cầu được hủy, **Then** hồ sơ, lịch sử và các quỹ chỉ có mình họ trở lại như trước, còn quỹ đã chuyển quyền thì họ là thành viên.
3. **Given** người dùng chọn để yêu cầu tiếp tục, **When** họ thoát ra, **Then** ngày xóa hẳn không thay đổi.

---

### User Story 5 - Gửi yêu cầu xóa khi không còn ứng dụng (Priority: P2)

Người đã gỡ ứng dụng mở một trang web, xác nhận danh tính và gửi yêu cầu xóa, không phải cài lại.

**Why this priority**: Google Play yêu cầu có trang này, nhưng đa số người dùng sẽ xóa ngay trong ứng dụng.

**Independent Test**: Mở trang web trên máy không cài ứng dụng và gửi yêu cầu xóa cho một tài khoản có quỹ.

**Acceptance Scenarios**:

1. **Given** người dùng không còn ứng dụng, **When** họ mở trang yêu cầu xóa và xác nhận danh tính, **Then** họ đi qua các bước xử lý quỹ, xem phần giải thích và xác nhận như trong ứng dụng.
2. **Given** một người không xác nhận được danh tính, **When** họ gửi yêu cầu, **Then** yêu cầu bị từ chối và trang không cho biết tài khoản đó có tồn tại hay không.

### Edge Cases

- Người đang giữ tiền của quỹ được nhắc số dư cần bàn giao, nhưng vẫn xóa được tài khoản.
- Người còn thiếu tiền đóng được nhắc số tiền thiếu, nhưng vẫn xóa được tài khoản. Phần còn thiếu vẫn hiện trong quỹ.
- Thành viên chỉ được thêm bằng tên, chưa nối tài khoản, không thể được chọn làm chủ quỹ mới.
- Người được chọn rời quỹ hoặc cũng vừa yêu cầu xóa tài khoản thì người dùng phải chọn người khác trước khi xác nhận.
- Có người vừa tham gia quỹ trước khi yêu cầu xóa được xác nhận thì quỹ đó không bị xóa theo nữa, và người dùng phải chọn chủ quỹ mới.
- Link mời của quỹ chờ bị xóa ngừng hoạt động từ lúc gửi yêu cầu, và dùng lại được nếu yêu cầu bị hủy.
- Mất mạng lúc xác nhận thì yêu cầu hoặc được ghi nhận trọn vẹn, hoặc không có gì thay đổi.
- Người đã xóa hẳn đăng nhập lại bằng cùng Google hoặc Apple thì được tạo tài khoản mới, không nối lại với dữ liệu cũ.

## Requirements *(mandatory)*

### Functional Requirements

**Gửi yêu cầu xóa**

- **FR-001**: Người dùng MUST tự gửi được yêu cầu xóa tài khoản ngay trong ứng dụng, từ mục Cá nhân.
- **FR-002**: Người dùng MUST gửi được yêu cầu xóa trên một trang web công khai mà không cần cài ứng dụng.
- **FR-003**: Trước khi xác nhận, hệ thống MUST cho thấy thông tin nào bị xóa, thông tin nào còn lại, ngày xóa hẳn và cách hủy, theo bảng "Dữ liệu sau khi xóa".
- **FR-004**: Hệ thống MUST yêu cầu người dùng xác nhận lại danh tính và xác nhận lần cuối trước khi ghi nhận yêu cầu.
- **FR-005**: Hệ thống MUST nhắc người đang giữ tiền quỹ hoặc còn thiếu tiền đóng, và MUST NOT chặn họ xóa tài khoản vì lý do đó.
- **FR-006**: Khi yêu cầu được ghi nhận, hệ thống MUST đăng xuất người dùng khỏi mọi máy.

**Quỹ của người xóa tài khoản**

- **FR-007**: Với mỗi quỹ có người khác đã có tài khoản, chủ quỹ MUST chọn một người trong số đó làm chủ quỹ mới trước khi xác nhận.
- **FR-008**: Khi yêu cầu được ghi nhận, người được chọn MUST trở thành chủ quỹ ngay mà không cần đồng ý trước, được báo trong ứng dụng, và việc chuyển quyền MUST được ghi vào nhật ký.
- **FR-009**: Với mỗi quỹ không còn ai khác có tài khoản, hệ thống MUST cảnh báo riêng, và xóa quỹ cùng lúc tài khoản bị xóa hẳn. Trong thời gian chờ, quỹ chưa bị xóa.
- **FR-010**: Chủ quỹ mới MUST nhận luôn việc giữ tiền của quỹ, và màn hình chọn MUST nói rõ điều này.

**Thời gian chờ và xóa hẳn**

- **FR-011**: Hệ thống MUST xóa hẳn tài khoản sau 14 ngày kể từ lúc ghi nhận yêu cầu, và hoàn tất không muộn hơn 20 ngày.
- **FR-012**: Trong thời gian chờ, người dùng MUST hủy được yêu cầu bằng cách đăng nhập lại và chọn giữ tài khoản. Chỉ đăng nhập thôi thì không hủy yêu cầu.
- **FR-013**: Khi yêu cầu bị hủy, các quyền đã chuyển cho người khác MUST giữ nguyên.
- **FR-014**: Hệ thống MUST gửi email khi ghi nhận yêu cầu và khi xóa xong, nếu tài khoản có email.

**Dữ liệu sau khi xóa**

- **FR-015**: Khi xóa hẳn, hệ thống MUST xử lý dữ liệu đúng theo bảng "Dữ liệu sau khi xóa", kể cả dữ liệu do bên cung cấp dịch vụ lưu giúp.
- **FR-016**: Trong mỗi quỹ còn lại, hệ thống MUST giữ tên hiển thị của người đã xóa như lúc xóa hẳn, kèm ghi chú "Đã xóa tài khoản" trong danh sách thành viên, và MUST NOT giữ thông tin nào khác về người đó.
- **FR-017**: Việc xóa tài khoản MUST NOT làm thay đổi số tiền, ngày, hạng mục, trạng thái giao dịch hoặc số dư của các quỹ còn lại.
- **FR-018**: Hệ thống MUST ngắt quyền đã được cấp với Google hoặc Apple khi xóa hẳn.

### Dữ liệu sau khi xóa

| Dữ liệu | Khi xóa hẳn |
| --- | --- |
| Hồ sơ tài khoản, email, cách đăng nhập | Xóa |
| Quỹ không còn ai khác có tài khoản, gồm giao dịch, tên thành viên và nhật ký | Xóa |
| Tên của người xóa trong các quỹ còn lại và nhật ký | Giữ, kèm ghi chú "Đã xóa tài khoản" trong danh sách thành viên |
| Khoản thu chi trong các quỹ còn lại | Giữ số tiền, ngày, hạng mục, nội dung |
| Tên, ảnh, mô tả của các quỹ còn lại | Giữ, vì thuộc về cả nhóm |

### Key Entities

- **Yêu cầu xóa**: tài khoản, thời điểm gửi, ngày xóa hẳn, nơi gửi (ứng dụng hoặc web), trạng thái: đang chờ, đã hủy, đã xong.
- **Chuyển quyền chủ quỹ**: quỹ, chủ quỹ cũ, chủ quỹ mới, thời điểm.
- **Thành viên đã xóa**: thành viên của một quỹ, còn tên hiển thị nhưng không còn nối với tài khoản nào.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Ít nhất 9 trên 10 người dùng thử tìm được mục xóa tài khoản trong dưới 30 giây mà không cần hướng dẫn.
- **SC-002**: Người không là chủ quỹ nào gửi xong yêu cầu xóa trong dưới 2 phút.
- **SC-003**: 100% yêu cầu không bị hủy được xóa xong trong vòng 20 ngày.
- **SC-004**: Số dư của mọi quỹ còn lại không đổi trước và sau khi một thành viên xóa tài khoản.
- **SC-005**: Không có quỹ nào còn hoạt động mà thiếu chủ quỹ sau khi một người xóa tài khoản.
- **SC-006**: Sau khi xóa hẳn, không tìm thấy email, cách đăng nhập hoặc hồ sơ của người đã xóa ở bất kỳ đâu trong ứng dụng. Chỉ còn tên trong các quỹ đã tham gia.

## Assumptions

- **Ngoại lệ với Q-01**: Q-01 không cho xóa quỹ đã có giao dịch. Vân chọn 5A ngày 2027-01-01, nên quỹ không còn ai khác có tài khoản được xóa cùng tài khoản của chủ quỹ. Đặc tả Q-01 đã ghi ngoại lệ này.
- **Giữ tên trong quỹ**: Vân chọn cách này để cả nhóm dễ đối chiếu. Tên vẫn là dữ liệu cá nhân, nên màn hình xóa và chính sách quyền riêng tư phải nói rõ tên được giữ và lý do. Cần người có chuyên môn pháp lý xác nhận trước khi phát hành, vì người dùng có thể yêu cầu xóa cả tên.
- Nội dung do người dùng tự gõ, như lý do chi hoặc tên quỹ, có thể nhắc đến tên một người. Hệ thống không tự tìm và sửa các nội dung này.
- Hạn 20 ngày dựa trên Nghị định 356/2025/NĐ-CP. Với dữ liệu do bên khác xử lý, nghị định cho thời hạn dài hơn, nhưng đặc tả này dùng chung mức 20 ngày. Cần người có chuyên môn pháp lý xem lại hạn này và dữ liệu được giữ trước khi phát hành.
- **Chủ quỹ giữ tiền**: theo đặc tả Q-01 cập nhật ngày 2027-01-01, sprint 1 chỉ có chủ quỹ và thành viên. Khi có người giữ quỹ riêng (TV-04, TV-06, sprint 5), cần bổ sung trường hợp người giữ quỹ xóa tài khoản.
- Trong thời gian chờ, tên của người dùng vẫn hiện như cũ trong các quỹ.
- Tài khoản không có email thì người dùng chỉ thấy xác nhận trên màn hình lúc gửi yêu cầu.
- Các mức trong Success Criteria là đề xuất ban đầu, chỉnh được sau khi dùng thử.
- Ngoài phạm vi: tự rời quỹ hoặc bị xóa khỏi quỹ (TV-05), bàn giao người giữ quỹ có chốt số dư và hai bên xác nhận (TV-06), đóng quỹ (Q-06), tạm khóa tài khoản, tải dữ liệu về trước khi xóa.
- Phụ thuộc: đăng ký, đăng nhập (TK-01), tạo và sửa quỹ (Q-01), phân quyền (TV-04), nhật ký chỉnh sửa (MB-02), và một trang web công khai.
