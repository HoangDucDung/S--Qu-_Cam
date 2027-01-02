# Feature Specification: Q-01 Tạo và sửa quỹ

**Feature**: 001-tao-sua-quy
**Created**: 2027-01-01
**Status**: Draft
**Input**: User description: "Phân tích rõ tính năng Q-01: Tạo và sửa quỹ. Đặt tên, loại quỹ, ảnh, mô tả", cùng câu trả lời 1ABC, 2AC, 3C, 4B, 5A, 6A của Vân ngày 2027-01-01.
**Cập nhật 2027-01-01**: Theo góp ý của Vân, bước tạo và sửa quỹ không còn hạng mục chi. Hạng mục chỉ xuất hiện khi ghi khoản chi và thay đổi theo loại quỹ. Thêm ngoại lệ ở FR-018 khi chủ quỹ xóa tài khoản (TK-05).

**Cập nhật 2027-01-01 (lần 2)**: Theo góp ý của Vân, màn hình tạo quỹ chỉ còn một quy tắc thu chi: khoản thành viên ghi có cần chủ quỹ duyệt hay không. Mọi thành viên đều ghi được thu chi. Người tạo quỹ là chủ quỹ và giữ tiền luôn. Bỏ FR-011 và FR-012, thêm FR-021 đến FR-024.

**Cập nhật 2027-01-01 (lần 3)**: Chọn sẵn loại Du lịch khi tạo quỹ (FR-007) và thêm quy tắc màu nền theo loại quỹ (FR-025).

**Cập nhật 2027-01-01 (lần 4)**: Tách phần chung của cả app và phần riêng của từng quỹ để không lẫn giữa các quỹ (FR-026 đến FR-029).

**Cập nhật 2027-01-01 (lần 5)**: Theo góp ý của Vân, bản này chỉ làm tạo và sửa quỹ. Các chức năng khác chỉ có khung, bấm vào thì báo đang phát triển (FR-032). Nút sửa quỹ nằm ngay trên thẻ quỹ (FR-033). FR-027 đến FR-029 để dành cho khi làm các chức năng đó.

**Cập nhật 2027-01-01 (lần 6)**: Theo yêu cầu của Vân, bấm vào một quỹ thì mở trang chi tiết của quỹ đó. Các chức năng trong trang chỉ có khung, bấm vào thì báo đang phát triển (FR-032, FR-034). Áp dụng lại thanh điều hướng của quỹ ở FR-027.

**Cập nhật 2027-01-02**: Bỏ nút sửa trên thẻ quỹ ở danh sách, chỉ còn nút sửa ở trang chi tiết quỹ. Tên và số dư trên thẻ dài quá thì cắt còn một dòng (FR-033).

## Clarifications

### Session 2027-01-01

- Q: Khi một thành viên ghi khoản chi, số dư quỹ giảm lúc nào? → A: Luôn coi là thành viên trả hộ. Quỹ ghi nợ người đó, số dư chỉ giảm khi quỹ trả lại tiền.
- Q: Loại quỹ bị khóa từ lúc có khoản thu chi nào? → A: Từ khoản đầu tiên được ghi, kể cả khoản đang chờ duyệt, bị từ chối hoặc đã hủy.
- Q: Ai nhìn thấy khoản đang chờ duyệt hoặc bị từ chối? → A: Chỉ chủ quỹ và người ghi. Cả nhóm thấy khoản đó sau khi được duyệt.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tạo quỹ mới (Priority: P1)

Một người muốn lập quỹ chung cho nhóm. Họ đặt tên, chọn loại quỹ, có thể thêm ảnh và mô tả, rồi được đưa thẳng đến bước mời thành viên.

**Why this priority**: Chưa có quỹ thì không dùng được tính năng nào khác.

**Independent Test**: Dùng một tài khoản mới, tạo một quỹ chỉ với tên và loại. Quỹ phải xuất hiện với số dư 0 đồng và người tạo là chủ quỹ.

**Acceptance Scenarios**:

1. **Given** người dùng đã đăng nhập, **When** họ nhập tên "Đà Lạt tháng 3", chọn loại Du lịch và bấm tạo, **Then** quỹ được tạo với số dư 0 đồng và họ là chủ quỹ, đồng thời là người giữ tiền.
2. **Given** người dùng đang tạo quỹ, **When** họ bỏ trống ảnh và mô tả, **Then** quỹ vẫn được tạo và dùng biểu tượng của loại quỹ thay cho ảnh.
3. **Given** người dùng chưa nhập tên, **When** họ bấm tạo, **Then** quỹ không được tạo và ô tên được chỉ rõ là còn thiếu. Loại quỹ luôn có sẵn một lựa chọn nên không bao giờ thiếu.
4. **Given** quỹ vừa được tạo, **When** màn hình tiếp theo mở ra, **Then** đó là bước mời thành viên, có nút vào trang chi tiết của quỹ vừa tạo.

---

### User Story 2 - Chọn loại quỹ và quy tắc thu chi (Priority: P1)

Loại quỹ quyết định biểu tượng ngay khi tạo, và danh sách hạng mục mà người dùng thấy sau này khi ghi khoản chi. Bước tạo quỹ không hỏi về hạng mục chi. Người tạo trả lời một câu hỏi duy nhất về quy tắc: khi thành viên ghi thu chi, có cần bạn duyệt không. Câu trả lời chọn sẵn là Có.

**Why this priority**: Một câu hỏi là đủ để nhóm biết ai chịu trách nhiệm cho số dư, và bước tạo quỹ vẫn ngắn.

**Independent Test**: Tạo lần lượt một quỹ cho mỗi loại. Mỗi quỹ có đúng biểu tượng của loại đó, quy tắc chọn sẵn là Có, và màn hình tạo quỹ không có phần nào về hạng mục chi.

**Acceptance Scenarios**:

1. **Given** người dùng mở màn hình tạo quỹ, **When** họ chưa chạm vào quy tắc thu chi, **Then** câu "Khi thành viên ghi thu chi, có cần bạn duyệt không?" đang chọn Có.
2. **Given** người dùng chọn Không, **When** họ tạo quỹ, **Then** quỹ lưu lựa chọn đó, và trước khi tạo họ đã thấy lời nhắc rằng khoản thành viên ghi có hiệu lực ngay: khoản thu cộng vào số dư, khoản chi thành nợ của quỹ.
3. **Given** người dùng chọn loại Khác, **When** họ nhập tên loại "Quỹ từ thiện", **Then** quỹ hiển thị tên loại đó.
4. **Given** quỹ có số dư 1.000.000 đồng và quy tắc là Không, **When** một thành viên ghi khoản chi 300.000 đồng, **Then** số dư vẫn là 1.000.000 đồng và quỹ nợ người đó 300.000 đồng. Khi quỹ trả lại tiền, số dư còn 700.000 đồng.
5. **Given** quy tắc là Có và một thành viên vừa ghi một khoản, **When** các thành viên khác mở quỹ, **Then** họ không thấy khoản đó, còn chủ quỹ và người ghi thấy khoản kèm nhãn Chờ duyệt. Sau khi chủ quỹ duyệt, cả nhóm thấy khoản đó.
6. **Given** người dùng đã chọn Không, **When** họ đổi sang loại quỹ khác, **Then** quy tắc vẫn là Không.
7. **Given** người dùng đang tạo hoặc sửa quỹ, **When** họ xem toàn bộ màn hình, **Then** không có hạng mục chi nào để chọn hoặc xem.
8. **Given** một quỹ loại Du lịch và một quỹ loại Gia đình, **When** người dùng ghi khoản chi ở từng quỹ (CHI-01), **Then** mỗi quỹ hiện danh sách hạng mục của loại đó theo bảng "Hạng mục chi theo loại quỹ".

---

### User Story 3 - Sửa thông tin quỹ (Priority: P2)

Chủ quỹ sửa tên, ảnh, mô tả khi thông tin thay đổi, và đổi loại quỹ khi chưa có giao dịch.

**Why this priority**: Cần thiết khi nhập sai, nhưng nhóm vẫn dùng được quỹ nếu chưa có.

**Independent Test**: Sửa một quỹ chưa có giao dịch, ghi một giao dịch, rồi sửa lại lần nữa.

**Acceptance Scenarios**:

1. **Given** chủ quỹ mở phần sửa quỹ, **When** họ đổi tên và lưu, **Then** mọi thành viên thấy tên mới và nhật ký ghi ai sửa, lúc nào, giá trị cũ và mới.
2. **Given** quỹ chưa từng có giao dịch, **When** chủ quỹ đổi loại quỹ, **Then** loại mới được lưu, quy tắc thu chi giữ nguyên, và lần ghi khoản chi sau đó dùng hạng mục của loại mới.
3. **Given** quỹ đã có ít nhất một giao dịch, kể cả giao dịch duy nhất đã bị chủ quỹ từ chối, **When** chủ quỹ mở phần sửa quỹ, **Then** loại quỹ bị khóa kèm lý do, còn tên, ảnh và mô tả vẫn sửa được.
4. **Given** một thành viên không phải chủ quỹ, **When** họ tìm cách sửa thông tin quỹ, **Then** việc sửa bị từ chối.

---

### User Story 4 - Xóa quỹ tạo nhầm (Priority: P3)

Chủ quỹ xóa một quỹ vừa tạo nhầm khi chưa ai khác tham gia và chưa có giao dịch.

**Why this priority**: Giúp danh sách quỹ gọn, nhưng ít khi xảy ra.

**Independent Test**: Xóa một quỹ trống, rồi thử xóa một quỹ đã có giao dịch và một quỹ đã có người tham gia.

**Acceptance Scenarios**:

1. **Given** quỹ chưa từng có giao dịch và chưa có người khác tham gia, **When** chủ quỹ chọn xóa và xác nhận, **Then** quỹ biến mất khỏi danh sách và link mời cũ không còn dùng được.
2. **Given** quỹ đã có giao dịch hoặc đã có người khác tham gia, **When** chủ quỹ mở phần sửa quỹ, **Then** quỹ không xóa được và lý do được nêu rõ.

### Edge Cases

- Tên chỉ gồm dấu cách được coi là chưa nhập tên.
- Người dùng có thể tạo hai quỹ trùng tên.
- Bấm tạo nhiều lần liên tiếp chỉ tạo ra một quỹ.
- Mất mạng khi đang tạo thì thông tin đã nhập được giữ lại để thử lại.
- Ảnh sai định dạng hoặc quá lớn thì bị từ chối kèm lý do, các thông tin khác vẫn giữ nguyên.
- Giao dịch đang chờ duyệt, bị từ chối hoặc đã hủy vẫn tính là đã có giao dịch, nên loại quỹ vẫn khóa và quỹ không xóa được.
- Thành viên chỉ được thêm bằng tên, chưa nối tài khoản, không tính là người khác đã tham gia và không ngăn việc xóa quỹ.
- Hai thành viên có thể cùng ghi một khoản chi vì không thấy khoản đang chờ của nhau. Chủ quỹ thấy cả hai và từ chối khoản trùng.
- Có người vào quỹ hoặc có giao dịch đầu tiên đúng lúc chủ quỹ đang xóa quỹ hay đổi loại thì điều kiện được kiểm tra lại khi lưu, và thao tác bị từ chối nếu không còn hợp lệ.

## Requirements *(mandatory)*

### Functional Requirements

**Tạo quỹ**

- **FR-001**: Người dùng đã đăng nhập MUST tạo được quỹ với tên và loại bắt buộc, ảnh và mô tả không bắt buộc.
- **FR-002**: Hệ thống MUST giới hạn tên từ 1 đến 60 ký tự và mô tả tối đa 300 ký tự.
- **FR-003**: Hệ thống MUST gán người tạo làm chủ quỹ, đồng thời là người giữ tiền. Màn hình tạo quỹ MUST NOT hỏi ai giữ tiền.
- **FR-004**: Quỹ mới MUST có số dư 0 đồng và dùng đơn vị Việt Nam đồng.
- **FR-005**: Sau khi tạo, hệ thống MUST mở bước mời thành viên và cho phép bỏ qua.
- **FR-006**: Hệ thống MUST cho phép các quỹ trùng tên.

**Loại quỹ**

- **FR-007**: Người dùng MUST chọn được một trong các loại Du lịch, Câu lạc bộ, Gia đình, Lớp, Khác. Khi mở màn hình tạo quỹ, loại Du lịch MUST được chọn sẵn.
- **FR-008**: Khi chọn Khác, người dùng MUST tự đặt được tên loại từ 1 đến 30 ký tự. Nếu bỏ trống, loại hiển thị là "Khác".
- **FR-009**: Khi chọn loại, hệ thống MUST dùng biểu tượng của loại đó cho quỹ chưa có ảnh.
- **FR-010**: Màn hình tạo và sửa quỹ MUST có đúng một quy tắc thu chi: "Khi thành viên ghi thu chi, có cần bạn duyệt không?", với hai lựa chọn Có và Không. Mặc định là Có ở mọi loại quỹ.
- **FR-011**: Đã bỏ. Quy tắc không còn phụ thuộc loại quỹ nên đổi loại không cần hỏi lại.
- **FR-012**: Đã bỏ. Quy tắc có hiệu lực ngay từ sprint 1.
- **FR-019**: Màn hình tạo quỹ và sửa quỹ MUST NOT hiện hoặc yêu cầu chọn hạng mục chi.
- **FR-020**: Khi ghi khoản chi (CHI-01), hệ thống MUST hiện danh sách hạng mục theo loại của quỹ đó, lấy từ bảng "Hạng mục chi theo loại quỹ".
- **FR-025**: Màu nền của quỹ MUST được lấy tự động theo loại quỹ, theo bảng "Màu nền theo loại quỹ". Người dùng không tự chọn màu.

**Quy tắc thu chi**

- **FR-021**: Mọi thành viên MUST ghi được khoản thu và khoản chi của quỹ.
- **FR-022**: Khi quy tắc là Có, khoản do thành viên ghi MUST ở trạng thái Chờ duyệt và chỉ có hiệu lực sau khi chủ quỹ duyệt, dù số tiền lớn hay nhỏ. Chủ quỹ từ chối thì số dư và nợ của quỹ đều không đổi.
- **FR-023**: Khi quy tắc là Không, khoản do thành viên ghi MUST có hiệu lực ngay. Màn hình MUST nhắc rằng khoản thu được cộng vào số dư kể cả khi tiền chưa về, và khoản chi thành nợ của quỹ.
- **FR-031**: Khoản đang chờ duyệt hoặc bị từ chối MUST chỉ hiện với chủ quỹ và người ghi, ở mọi nơi trong ứng dụng, gồm danh sách giao dịch, báo cáo, thông báo và nhật ký chỉnh sửa. Khi khoản được duyệt, mọi thành viên MUST thấy khoản đó, người ghi và thời điểm ghi. Khoản đã có hiệu lực rồi bị hủy vẫn hiện với mọi thành viên.
- **FR-030**: Khi khoản thu do thành viên ghi có hiệu lực, số dư MUST tăng đúng số tiền đó. Khi khoản chi do thành viên ghi có hiệu lực, hệ thống MUST ghi quỹ nợ người đó đúng số tiền đã chi và giữ nguyên số dư. Số dư chỉ giảm khi quỹ trả lại tiền (CHI-04).
- **FR-024**: Khoản do chủ quỹ ghi MUST được tính vào số dư ngay ở cả hai lựa chọn. Cả nhóm vẫn thấy ai ghi và ghi lúc nào.

**Khung các chức năng khác**

- **FR-032**: Khi bấm vào mục Thông báo, một chức năng chưa làm trong trang chi tiết quỹ, các cách mời thành viên hoặc mục chưa làm trong Cá nhân, hệ thống MUST hiện "Tính năng đang phát triển" kèm tên tính năng, và MUST NOT mở màn hình riêng của chức năng đó.
- **FR-033**: Trang chi tiết quỹ MUST có nút sửa nếu người dùng là chủ quỹ. Thành viên không thấy nút này. Thẻ quỹ ở danh sách MUST NOT có nút sửa. Tên quỹ và số dư trên thẻ MUST hiện tối đa một dòng, phần dài quá thay bằng dấu ba chấm. Sau khi lưu hoặc thoát màn sửa, hệ thống đưa người dùng về trang chi tiết quỹ.
- **FR-034**: Khi bấm vào một quỹ, hệ thống MUST mở trang chi tiết của quỹ đó, gồm tên, loại, ảnh hoặc biểu tượng, mô tả, số người, số dư, tổng thu, tổng chi và tối đa 3 giao dịch gần nhất. Quỹ chưa có giao dịch thì nói rõ là chưa có. Trang có khung cho Ghi thu, Ghi chi, Chờ duyệt, Mời (chỉ chủ quỹ thấy), danh sách thành viên, đợt thu, mã QR, lời nhắc, nhật ký, link xem và quyết toán.

**Điều hướng: việc của quỹ nào nằm trong quỹ đó**

FR-028 và FR-029 chưa áp dụng ở bản này, chỉ áp dụng khi làm các chức năng tương ứng. Ở FR-027, thanh của quỹ đã có đủ năm mục, nhưng bấm Giao dịch, Đóng tiền, Báo cáo hoặc Thêm thì báo đang phát triển.


- **FR-026**: Thanh điều hướng chung của app MUST chỉ có ba mục: Quỹ, Thông báo, Cá nhân. Giao dịch, đóng tiền và báo cáo MUST NOT nằm ở thanh này.
- **FR-027**: Khi mở một quỹ, thanh điều hướng MUST đổi thành thanh của riêng quỹ đó, gồm năm mục: Tổng quan, Giao dịch, Đóng tiền, Báo cáo, Thêm. Mỗi mục chỉ hiện dữ liệu của quỹ đang mở, và tên cùng màu của quỹ MUST luôn có ở đầu màn hình.
- **FR-028**: Thông báo MUST gom việc cần xử lý ở mọi quỹ. Mỗi dòng MUST ghi tên quỹ và mở đúng chỗ trong quỹ đó khi bấm.
- **FR-029**: Nhắc đóng tiền MUST thực hiện trong mục Đóng tiền của một quỹ, và chỉ gửi cho người chưa đóng của quỹ đó.

Nhật ký chỉnh sửa sẽ nằm trong mục Thêm của quỹ khi làm MB-02. Hồ sơ, đăng xuất và xóa tài khoản nằm trong Cá nhân. Nội dung bên trong của từng mục thuộc đặc tả của tính năng tương ứng (SO-01, THU-02, TB-01, BC-01, TB-03).

**Sửa và xóa quỹ**

- **FR-013**: Chỉ chủ quỹ MUST được sửa tên, ảnh, mô tả, loại và quy tắc thu chi, hoặc xóa quỹ. Mọi người khác bị từ chối dù thao tác bằng cách nào.
- **FR-014**: Hệ thống MUST khóa loại quỹ, gồm cả tên loại tự đặt, kể từ giao dịch đầu tiên được ghi, dù giao dịch đó đang chờ duyệt, đã có hiệu lực, bị từ chối hay đã hủy. Màn hình sửa quỹ MUST nêu lý do khóa.
- **FR-015**: Khi loại quỹ đã khóa, chủ quỹ MUST vẫn đổi được quy tắc thu chi. Thay đổi chỉ áp dụng cho khoản ghi sau đó.
- **FR-016**: Hệ thống MUST ghi mỗi lần tạo và sửa quỹ vào nhật ký: ai, lúc nào, giá trị cũ và mới.
- **FR-017**: Chủ quỹ MUST xóa được quỹ khi quỹ chưa từng có giao dịch và chưa có người khác tham gia, sau một bước xác nhận.
- **FR-018**: Hệ thống MUST từ chối xóa quỹ trong mọi trường hợp khác và nêu lý do. Ngoại lệ duy nhất: khi chủ quỹ xóa tài khoản và quỹ không còn ai khác có tài khoản, quỹ bị xóa theo đặc tả TK-05.

### Màu nền theo loại quỹ

| Loại quỹ | Màu nền | Mã màu | Tên trong design system |
| --- | --- | --- | --- |
| Du lịch | Xanh da trời | `#6FD0FF` | `type-travel` |
| Câu lạc bộ | Xanh chanh | `#C9F04F` | `type-club` |
| Gia đình | Hồng | `#FFA6CB` | `type-family` |
| Lớp | Tím nhạt | `#BFA8FF` | `type-class` |
| Khác | Vàng | `#FFD439` | `type-other` |

- Màu này dùng cho thẻ quỹ ở danh sách quỹ, đầu trang quỹ, đầu màn hình tạo và sửa quỹ, nhật ký và bước mời thành viên.
- Các quỹ cùng loại có cùng màu. Phân biệt chúng bằng tên, và bằng ảnh nếu có.
- Quỹ có ảnh riêng vẫn giữ màu của loại. Ảnh chỉ thay hình minh họa.
- Đổi loại quỹ thì màu đổi theo ngay. Quỹ loại Khác luôn dùng màu vàng, dù đặt tên loại là gì.
- Chữ trên các màu này luôn là nâu đen `#1F1206`, không dùng chữ trắng.
- Màu cam chủ đạo dành cho nút chính và đầu trang chủ, không dùng làm màu quỹ.

### Hạng mục chi theo loại quỹ

Danh sách này chỉ dùng ở màn hình ghi khoản chi (CHI-01), không hiện khi tạo hoặc sửa quỹ.

| Loại quỹ | Hạng mục khi ghi khoản chi |
| --- | --- |
| Du lịch | Đi lại, Chỗ ở, Ăn uống, Vé tham quan, Khác |
| Câu lạc bộ | Tiền sân, Dụng cụ, Nước uống, Liên hoan, Khác |
| Gia đình | Ăn uống, Hóa đơn, Sức khỏe, Hiếu hỉ, Khác |
| Lớp | Hoạt động, In ấn, Quà tặng, Liên hoan, Khác |
| Khác | Ăn uống, Mua sắm, Đi lại, Khác |

### Key Entities

- **Quỹ**: tên, loại, ảnh, mô tả, chủ quỹ, quy tắc thu chi. Có nhiều thành viên và giao dịch.
- **Loại quỹ**: tên, biểu tượng, màu nền và danh sách hạng mục chi. Mỗi quỹ có một loại.
- **Quy tắc thu chi**: khoản thành viên ghi có cần chủ quỹ duyệt hay không. Thuộc về từng quỹ, nên đổi ở một quỹ không ảnh hưởng quỹ khác.
- **Hạng mục chi**: danh sách lấy theo loại quỹ, chỉ hiện khi ghi khoản chi. Hạng mục tự tạo thuộc CHI-03.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Ít nhất 9 trên 10 người dùng mới tạo được quỹ mà không cần hướng dẫn.
- **SC-002**: Người dùng tạo xong một quỹ chỉ có tên và loại trong dưới 1 phút.
- **SC-003**: Ít nhất 7 trên 10 quỹ mới có lời mời được gửi ngay ở bước sau khi tạo.
- **SC-004**: Ít nhất 8 trên 10 quỹ được tạo mà không quay lại sửa quy tắc thu chi trong tuần đầu.
- **SC-005**: Không có quỹ nào đã có giao dịch bị xóa hoặc bị đổi loại, trừ ngoại lệ ở FR-018.

## Assumptions

- **Một quy tắc thu chi (Vân chốt ngày 2027-01-01)**: thay cho hai cài đặt cũ là ai được ghi chi và khi nào cần duyệt.
- **Chủ quỹ giữ tiền (Vân chốt ngày 2027-01-01)**: ở sprint 1 chỉ có hai vai trò là chủ quỹ và thành viên. Giao việc giữ tiền cho người khác và người chỉ xem (TV-04) làm ở sprint 5, cùng bàn giao người giữ quỹ (TV-06).
- Duyệt thu chi (MB-04) làm ở sprint 1 để quy tắc có hiệu lực ngay. Ứng trước (CHI-04) cũng đưa lên sprint 1, vì mọi khoản chi do thành viên ghi đều là trả hộ quỹ (FR-030).
- Hạng mục chi theo loại quỹ, giới hạn ký tự và các mức trong Success Criteria là đề xuất ban đầu, chỉnh được sau khi dùng thử.
- Ảnh quỹ là ảnh thông dụng, tối đa 10 MB.
- Tên loại tự đặt chỉ dùng cho quỹ đó, không lưu thành mẫu chung.
- Bản đầu tiên mỗi quỹ có một chủ quỹ.
- Ngoài phạm vi: nội dung trang tổng quan quỹ (Q-03) ngoài FR-034, thông báo (TB-03), báo cáo (BC-01), màn hình xem nhật ký (MB-02), màn hình ghi khoản chi (CHI-01), màn hình duyệt (MB-04), ứng trước (CHI-04), gửi lời mời (TV-01), đổi vai trò (TV-04), tự tạo và sửa hạng mục chi (CHI-03), số dư ban đầu (Q-04), mục tiêu quỹ (Q-05), đóng quỹ (Q-06), sao chép quỹ (Q-07), và các phần còn lại của mẫu quỹ (MAU-01 đến MAU-04).
- Phụ thuộc: đăng nhập (TK-01), duyệt thu chi (MB-04), mời thành viên (TV-01), hạng mục chi (CHI-03), nhật ký chỉnh sửa (MB-02).
