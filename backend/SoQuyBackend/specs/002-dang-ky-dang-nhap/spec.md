# Feature Specification: TK-01 Đăng ký, đăng nhập

**Feature**: 002-dang-ky-dang-nhap
**Created**: 2027-01-01
**Status**: Draft
**Input**: User description: "TK-01", cùng câu trả lời 1A, 2A, 3A, 4A của Vân ngày 2027-01-01.
**Cập nhật 2027-01-01**: Theo góp ý của Vân, bỏ ô xác nhận đủ 16 tuổi ở màn hình đăng ký (FR-005).
**Cập nhật 2027-01-01 (lần 2)**: Theo góp ý của Vân, bỏ bước xác nhận sau Google và Apple. Xác nhận xong là vào thẳng ứng dụng. Việc đồng ý điều khoản chuyển thành dòng chữ có link ở màn hình đăng nhập.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tạo tài khoản lần đầu (Priority: P1)

Một người mới mở ứng dụng, chọn Google hoặc Apple, xác nhận trên trang của họ rồi vào thẳng danh sách quỹ. Họ không phải đặt hay nhớ mật khẩu nào.

**Why this priority**: Chưa có tài khoản thì không tạo hoặc tham gia quỹ được.

**Independent Test**: Dùng một tài khoản Google và một tài khoản Apple chưa từng vào ứng dụng, tạo tài khoản với từng cách và kiểm tra cả hai đều đến được danh sách quỹ trống.

**Acceptance Scenarios**:

1. **Given** người dùng đang ở màn hình đăng nhập, **When** họ bấm Tiếp tục với Google hoặc Tiếp tục với Apple, **Then** trang xác nhận của Google hoặc Apple mở ra.
2. **Given** người dùng chưa có tài khoản, **When** họ xác nhận xong ở Google hoặc Apple, **Then** tài khoản được tạo và danh sách quỹ trống mở ra ngay, không qua bước nào khác.
3. **Given** người dùng đang ở trang của Google hoặc Apple, **When** họ quay lại mà chưa xác nhận, **Then** màn hình đăng nhập hiện lại, không có tài khoản nào được tạo và thông tin của họ không được lưu.
4. **Given** người dùng đang ở màn hình đăng nhập, **When** họ bấm Điều khoản sử dụng hoặc Chính sách quyền riêng tư, **Then** trang tương ứng mở ra, và nút quay lại đưa họ về màn hình đăng nhập.
5. **Given** người mới có tên ở Google hoặc Apple dài hơn 50 ký tự (với Apple, tối đa 200 ký tự), **When** tài khoản được tạo, **Then** tên hiển thị là 50 ký tự đầu của tên đó, và việc tạo tài khoản không bị chặn.
6. **Given** người mới đang ở màn hình đăng nhập có dòng đồng ý điều khoản, **When** họ bấm tiếp tục và tài khoản được tạo, **Then** hệ thống lưu thời điểm đồng ý và đúng phiên bản điều khoản đang áp dụng lúc đó.
7. **Given** người dùng đang xác nhận ở trang của Google hoặc Apple, **When** trang đó liệt kê thông tin sẽ chia sẻ, **Then** ứng dụng chỉ xin tên và email, và ngoài tên, email và mã nhận diện dùng để đăng nhập lại, hệ thống không lưu danh bạ, ảnh đại diện hoặc dữ liệu nào khác từ Google hoặc Apple.

---

### User Story 2 - Đăng nhập lại (Priority: P1)

Người đã có tài khoản mở ứng dụng là dùng được ngay. Khi đổi máy hoặc đã đăng xuất, họ chọn lại Google hoặc Apple và thấy đủ các quỹ của mình.

**Why this priority**: Nếu không quay lại được tài khoản cũ, người dùng sẽ nghĩ là mất quỹ.

**Independent Test**: Tạo tài khoản có một quỹ trên máy thứ nhất, đăng nhập ở máy thứ hai và so danh sách quỹ.

**Acceptance Scenarios**:

1. **Given** người dùng đã đăng nhập trước đó, **When** họ đóng rồi mở lại ứng dụng, **Then** họ vào thẳng danh sách quỹ mà không phải đăng nhập lại.
2. **Given** người dùng đã có tài khoản, **When** họ đăng nhập trên máy khác, **Then** họ thấy đúng các quỹ và vai trò của mình, và máy cũ vẫn đăng nhập.
3. **Given** người dùng đã tạo tài khoản bằng Google, **When** họ đăng nhập bằng Apple có cùng email đã xác minh, **Then** họ vào đúng tài khoản cũ.
4. **Given** người dùng đã tạo tài khoản bằng Google, **When** họ chọn Apple với email khác hoặc email được ẩn, **Then** một tài khoản mới được tạo, và ứng dụng báo rõ đó là tài khoản mới tạo bằng Apple.

---

### User Story 3 - Vào quỹ từ link mời (Priority: P1)

Người được mời bấm link, thấy tên quỹ và ai mời mình trước, rồi mới đăng nhập khi quyết định tham gia.

**Why this priority**: Phần lớn người dùng đến từ lời mời. Nếu bị bắt đăng nhập mà chưa biết lý do, họ dễ bỏ cuộc.

**Independent Test**: Mở một link mời trên máy chưa đăng nhập, tham gia quỹ và kiểm tra người đó đến đúng quỹ.

**Acceptance Scenarios**:

1. **Given** người chưa đăng nhập, **When** họ mở link mời còn hiệu lực, **Then** họ thấy tên quỹ và tên người mời, không thấy số dư, giao dịch hoặc danh sách thành viên.
2. **Given** người chưa đăng nhập đang xem lời mời, **When** họ bấm tham gia và đăng nhập xong, **Then** họ trở lại đúng lời mời đó để hoàn tất việc tham gia, không phải mở lại link.
3. **Given** người đã đăng nhập, **When** họ mở link mời, **Then** họ tham gia được mà không phải đăng nhập lại.
4. **Given** link mời không còn hiệu lực, **When** người chưa đăng nhập mở link, **Then** họ thấy thông báo link không dùng được và không thấy thông tin nào của quỹ.

---

### User Story 4 - Đăng xuất (Priority: P2)

Người dùng đăng xuất khỏi máy đang dùng, ví dụ khi dùng chung máy hoặc muốn đổi tài khoản.

**Why this priority**: Cần cho người dùng chung máy, nhưng không cản các luồng chính.

**Independent Test**: Đăng nhập trên hai máy, đăng xuất ở một máy và kiểm tra cả hai.

**Acceptance Scenarios**:

1. **Given** người dùng đang đăng nhập trên hai máy, **When** họ đăng xuất và xác nhận ở một máy, **Then** máy đó về màn hình đăng nhập và không còn xem được quỹ, còn máy kia vẫn đăng nhập.
2. **Given** người dùng đã đăng xuất, **When** họ đăng nhập lại, **Then** các quỹ của họ còn nguyên.

### Edge Cases

- Người dùng hủy giữa chừng ở màn hình của Google hoặc Apple thì quay về màn hình đăng nhập, không hiện lỗi.
- Mất mạng hoặc Google, Apple đang gặp sự cố thì có thông báo dễ hiểu và nút thử lại.
- Google hoặc Apple không cung cấp tên thì tên hiển thị là "Thành viên mới". Người dùng đổi được khi có Hồ sơ cá nhân (TK-03, sprint 2).
- Người dùng chọn ẩn email với Apple vẫn tạo được tài khoản.
- Email chưa được xác minh thì không được dùng để nối vào tài khoản đã có.
- Bấm xác nhận nhiều lần liên tiếp chỉ tạo ra một tài khoản.
- Hai người trùng tên hiển thị là hợp lệ.
- Người dùng đổi email ở Google hoặc Apple sau khi đã tạo tài khoản thì vẫn vào đúng tài khoản cũ bằng cách đăng nhập đó.
- Link mời hết hiệu lực trong lúc người dùng đang đăng nhập thì họ vẫn có tài khoản, thấy thông báo và về danh sách quỹ.
- Người đang trong thời gian chờ xóa tài khoản đăng nhập lại thì theo đặc tả TK-05.

## Requirements *(mandatory)*

### Functional Requirements

**Đăng ký và đăng nhập**

- **FR-001**: Người dùng MUST đăng ký và đăng nhập được bằng tài khoản Google hoặc tài khoản Apple, và cả hai cách đều có trên mọi loại điện thoại được hỗ trợ.
- **FR-002**: Hệ thống MUST dùng chung một luồng cho đăng ký và đăng nhập. Người dùng không phải tự chọn mình là người mới hay người cũ.
- **FR-003**: Hệ thống MUST NOT yêu cầu người dùng đặt mật khẩu riêng cho ứng dụng.
- **FR-004**: Hệ thống MUST lấy tên hiển thị từ Google hoặc Apple, tối đa 50 ký tự. Nếu không có tên, hệ thống MUST dùng tên tạm "Thành viên mới".
- **FR-005**: Đã bỏ. Màn hình đăng ký không hỏi và không yêu cầu xác nhận tuổi.
- **FR-006**: Màn hình đăng nhập MUST hiện dòng "Bằng cách tiếp tục bạn đồng ý với Điều khoản sử dụng và Chính sách quyền riêng tư". Hai cụm từ này MUST là link mở hai trang tương ứng, đọc được khi chưa đăng nhập.
- **FR-007**: Hệ thống MUST lưu thời điểm đồng ý và phiên bản điều khoản mà người dùng đã đồng ý.
- **FR-008**: Hệ thống MUST chỉ lấy tên và email từ Google hoặc Apple, không lấy danh bạ hoặc dữ liệu khác.

**Một người, một tài khoản**

- **FR-009**: Khi hai cách đăng nhập có cùng email đã xác minh, hệ thống MUST đưa người dùng vào cùng một tài khoản.
- **FR-010**: Khi chưa có tài khoản phù hợp, hệ thống MUST tạo tài khoản mới ngay sau khi Google hoặc Apple xác nhận, đưa người dùng vào thẳng ứng dụng và báo rằng đó là tài khoản mới.

**Duy trì đăng nhập**

- **FR-011**: Hệ thống MUST giữ trạng thái đăng nhập cho đến khi người dùng đăng xuất hoặc tài khoản bị xóa.
- **FR-012**: Người dùng MUST đăng nhập được trên nhiều máy cùng lúc và thấy cùng dữ liệu.
- **FR-013**: Người dùng MUST đăng xuất được khỏi máy đang dùng, sau một bước xác nhận. Việc này không ảnh hưởng các máy khác.

**Lời mời và quyền xem**

- **FR-014**: Người chưa đăng nhập mở link mời còn hiệu lực MUST thấy tên quỹ và tên người mời, và MUST NOT thấy số dư, giao dịch hoặc danh sách thành viên.
- **FR-015**: Sau khi đăng nhập từ lời mời, hệ thống MUST đưa người dùng trở lại đúng lời mời đó.
- **FR-016**: Ngoài thông tin lời mời ở FR-014, hệ thống MUST từ chối mọi yêu cầu xem hoặc sửa dữ liệu quỹ từ người chưa đăng nhập, dù thao tác bằng cách nào.

### Key Entities

- **Tài khoản**: tên hiển thị, email nếu có, thời điểm tạo. Tham gia được nhiều quỹ.
- **Cách đăng nhập**: Google hoặc Apple. Một tài khoản có một hoặc hai cách.
- **Xác nhận khi đăng ký**: đồng ý điều khoản, phiên bản điều khoản, thời điểm.
- **Phiên đăng nhập**: một máy đang đăng nhập vào một tài khoản.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Ít nhất 9 trên 10 người mới tạo được tài khoản mà không cần hướng dẫn.
- **SC-002**: Người mới đi từ màn hình đăng nhập đến danh sách quỹ trong dưới 1 phút.
- **SC-003**: Ít nhất 8 trên 10 người bấm tham gia từ link mời hoàn tất đăng nhập và trở lại đúng lời mời.
- **SC-004**: Người đổi máy thấy lại đủ các quỹ của mình trong 100% số lần đăng nhập đúng cách cũ.
- **SC-005**: Không có trường hợp người chưa đăng nhập xem được số dư, giao dịch hoặc danh sách thành viên.

## Assumptions

- **Khác với kế hoạch sprint**: kế hoạch sprint 1 ghi một cách đăng nhập. Vân đã chọn hai cách, Google và Apple. Số điện thoại và email bằng mã để sau, chưa xếp lịch.
- Ứng dụng là ứng dụng điện thoại, giống prototype. Việc chọn điện thoại hay web trước vẫn chưa được chốt chính thức.
- **Độ tuổi (Vân chốt ngày 2027-01-01)**: bỏ ô xác nhận đủ 16 tuổi khi đăng ký. Mức tuổi tối thiểu, nếu có, ghi trong điều khoản sử dụng. Người dưới 16 tuổi vẫn được thêm vào quỹ bằng tên (TV-02). Cần người có chuyên môn pháp lý xem cách làm này có đủ với quy định về dữ liệu trẻ em trước khi phát hành.
- Mất quyền vào tài khoản Google hoặc Apple thì khôi phục qua Google hoặc Apple. Các cách khác thuộc TK-02 (sprint 2).
- **Cách đồng ý điều khoản (Vân chốt ngày 2027-01-01)**: người dùng đồng ý bằng cách bấm tiếp tục, không có ô đánh dấu. Luật Bảo vệ dữ liệu cá nhân yêu cầu sự đồng ý rõ ràng và riêng cho từng mục đích, nên cần người có chuyên môn pháp lý xác nhận cách này là đủ trước khi phát hành.
- Giới hạn 50 ký tự và các mức trong Success Criteria là đề xuất ban đầu, chỉnh được sau khi dùng thử.
- Ngoài phạm vi: gộp hai tài khoản khác email, khôi phục tài khoản (TK-02), sửa hồ sơ và ảnh đại diện (TK-03), xóa tài khoản (TK-05), khóa ứng dụng (BM-02), xem và đăng xuất máy khác (BM-04), nối tài khoản mới với tên đã có trong quỹ (TV-01, TV-02), xem quỹ qua link không cần đăng nhập (MB-01).
- Phụ thuộc: nội dung điều khoản và chính sách quyền riêng tư, mời thành viên (TV-01), phân quyền (TV-04), lưu dữ liệu trên máy chủ (BM-01).
