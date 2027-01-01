using System.Diagnostics.CodeAnalysis;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;

namespace Project.SoQuy.Domain.Managers.Funds
{
    /// <summary>
    /// Quy tắc của quỹ, dùng chung cho mọi tính năng chạm vào quỹ. Không đọc, không lưu DB: bên gọi khóa dòng quỹ
    /// (<c>IFundRepository.GetForUpdateAsync</c>) rồi mới kiểm và ghi.
    /// </summary>
    public interface IFundManager
    {
        /// <summary>
        /// Chỉ cho qua khi quỹ còn và <paramref name="member"/> là thành viên đang có tài khoản của chính quỹ đó
        /// </summary>
        /// <param name="fund">Quỹ, null khi không tìm thấy</param>
        /// <param name="member">Dòng thành viên của người gọi, null khi không có</param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3132 (HTTP 404) — không phân biệt sai mã, đã xóa hay người ngoài</exception>
        void EnsureMember([NotNull] FundEntity? fund, [NotNull] FundMemberEntity? member);

        /// <summary>
        /// Như <see cref="EnsureMember"/>, và người đó phải là chủ quỹ
        /// </summary>
        /// <param name="fund">Quỹ, null khi không tìm thấy</param>
        /// <param name="member">Dòng thành viên của người gọi, null khi không có</param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3132 (HTTP 404) — không thấy quỹ; 3133 (HTTP 403) — không phải chủ quỹ</exception>
        void EnsureOwner([NotNull] FundEntity? fund, [NotNull] FundMemberEntity? member);

        /// <summary>
        /// Dựng quỹ mới từ thông tin người dùng nhập: bỏ dấu cách hai đầu, trống → null, bỏ tên loại tự đặt khi loại không phải Khác,
        /// số dư 0, chưa có giao dịch. Chưa lưu
        /// </summary>
        /// <param name="info">Thông tin người dùng nhập</param>
        /// <param name="requestId">Mã yêu cầu của app, chống tạo trùng</param>
        /// <param name="ownerUserId">Người tạo, thành chủ quỹ</param>
        /// <param name="now">Giờ tạo, UTC</param>
        FundEntity Create(FundInfo info, Guid requestId, Guid ownerUserId, DateTime now);

        /// <summary>
        /// Dựng dòng thành viên cho chủ của quỹ vừa tạo. Chưa lưu
        /// </summary>
        /// <param name="fund">Quỹ vừa tạo</param>
        /// <param name="fullName">Họ tên trong hồ sơ của chủ quỹ, cắt ở giới hạn tên thành viên</param>
        /// <param name="now">Giờ vào quỹ, UTC</param>
        FundMemberEntity CreateOwnerMember(FundEntity fund, string fullName, DateTime now);

        /// <summary>
        /// Dựng dòng nhật ký tạo quỹ, chỉ gồm trường có giá trị. Chưa lưu
        /// </summary>
        /// <param name="fund">Quỹ vừa tạo</param>
        /// <param name="actor">Thành viên đã tạo</param>
        /// <param name="now">Thời điểm, UTC</param>
        FundAuditLogEntity LogCreated(FundEntity fund, FundMemberEntity actor, DateTime now);

        /// <summary>
        /// Chỉ cho qua khi quỹ chưa từng có giao dịch, ở bất kỳ trạng thái nào
        /// </summary>
        /// <param name="fund">Quỹ đang được khóa dòng</param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3134 (HTTP 409) — loại quỹ và tên loại đã khóa</exception>
        void EnsureTypeEditable(FundEntity fund);

        /// <summary>
        /// Thay thông tin quỹ bằng giá trị người dùng gửi, sau khi chuẩn hóa như lúc tạo. Loại hoặc tên loại khác giá trị đang có thì kiểm
        /// <see cref="EnsureTypeEditable"/> TRƯỚC khi gán bất kỳ trường nào. Có thay đổi mới ghi <c>UpdatedAt</c>. Chưa lưu
        /// </summary>
        /// <param name="fund">Quỹ đang được khóa dòng</param>
        /// <param name="info">Thông tin người dùng gửi</param>
        /// <param name="now">Giờ sửa, UTC</param>
        /// <returns>Các trường thật sự đổi, rỗng khi không đổi gì</returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3134 (HTTP 409) — đổi loại khi đã khóa, không trường nào bị sửa</exception>
        IReadOnlyList<FundChange> UpdateInfo(FundEntity fund, FundInfo info, DateTime now);

        /// <summary>
        /// Đặt, thay hoặc gỡ ảnh quỹ và ghi <c>UpdatedAt</c>. Nhật ký chỉ ghi có ảnh hay không, vì tệp cũ bị xóa. Chưa lưu, không đụng tệp
        /// </summary>
        /// <param name="fund">Quỹ đang được khóa dòng</param>
        /// <param name="storedFileName">Khóa tệp mới, null = gỡ ảnh</param>
        /// <param name="now">Giờ sửa, UTC</param>
        /// <returns>Thay đổi để ghi nhật ký, rỗng khi gỡ ảnh mà quỹ vốn không có ảnh</returns>
        IReadOnlyList<FundChange> SetImage(FundEntity fund, string? storedFileName, DateTime now);

        /// <summary>
        /// Dựng dòng nhật ký sửa quỹ. Chưa lưu
        /// </summary>
        /// <param name="fund">Quỹ</param>
        /// <param name="actor">Thành viên đã sửa</param>
        /// <param name="changes">Các trường đã đổi, không rỗng</param>
        /// <param name="now">Thời điểm, UTC</param>
        FundAuditLogEntity LogUpdated(FundEntity fund, FundMemberEntity actor, IReadOnlyList<FundChange> changes, DateTime now);

        /// <summary>
        /// Vì sao quỹ không xóa được. Vừa có giao dịch vừa có người khác → đã có giao dịch. Không ném lỗi
        /// </summary>
        /// <param name="fund">Quỹ</param>
        /// <param name="hasOtherAccounts">Kết quả của <c>IFundMemberRepository.HasOtherAccountsAsync</c></param>
        FundDeleteBlockReason GetDeleteBlockReason(FundEntity fund, bool hasOtherAccounts);

        /// <summary>
        /// Chỉ cho qua khi quỹ xóa được, theo đúng quy tắc của <see cref="GetDeleteBlockReason"/>
        /// </summary>
        /// <param name="fund">Quỹ đang được khóa dòng</param>
        /// <param name="hasOtherAccounts">Kết quả của <c>IFundMemberRepository.HasOtherAccountsAsync</c>, đọc SAU khi khóa</param>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">3135 (HTTP 409) — đã từng có giao dịch; 3136 (HTTP 409) — còn người khác đang có tài khoản</exception>
        void EnsureDeletable(FundEntity fund, bool hasOtherAccounts);

        /// <summary>
        /// Đánh dấu xóa mềm quỹ và mọi thành viên. Chưa lưu. Không kiểm điều kiện: gọi <see cref="EnsureDeletable"/> trước
        /// </summary>
        /// <param name="fund">Quỹ đang được khóa dòng</param>
        /// <param name="members">Mọi thành viên của quỹ</param>
        /// <param name="now">Giờ xóa, UTC</param>
        void MarkDeleted(FundEntity fund, IEnumerable<FundMemberEntity> members, DateTime now);

        /// <summary>
        /// Dựng dòng nhật ký xóa quỹ, không có trường thay đổi nào. Chưa lưu
        /// </summary>
        /// <param name="fund">Quỹ</param>
        /// <param name="actor">Thành viên đã xóa</param>
        /// <param name="now">Thời điểm, UTC</param>
        FundAuditLogEntity LogDeleted(FundEntity fund, FundMemberEntity actor, DateTime now);
    }
}
