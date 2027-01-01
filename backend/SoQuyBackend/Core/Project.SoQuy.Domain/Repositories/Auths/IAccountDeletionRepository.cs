using Project.SoQuy.Domain.Entities;

namespace Project.SoQuy.Domain.Repositories.Auths
{
    /// <summary>
    /// Xoá tài khoản: xoá CỨNG người dùng và mọi dữ liệu gắn với họ (hồ sơ, dữ liệu nghiệp vụ, phiên đăng nhập).
    /// Khác các thao tác xoá khác (xoá mềm) — người dùng yêu cầu xoá hẳn, không giữ lịch sử.
    /// Các hàm ghi chạy NGAY trong transaction đang mở, không cần <c>CommitAsync</c>, bỏ qua change tracker. Thứ tự theo khoá ngoại:
    /// <see cref="DetachMembersAsync"/> → <see cref="DeleteOwnedFundsAsync"/> → <see cref="DeleteUserAsync"/>.
    /// </summary>
    public interface IAccountDeletionRepository
    {
        /// <summary>
        /// Khoá tệp đã lưu (ảnh đại diện tự tải lên; kể cả tệp của bản ghi đã xoá mềm) của
        /// người dùng — để xoá tệp vật lý SAU khi xoá dữ liệu. Chỉ đọc (AsNoTracking), bỏ qua query filter xoá mềm.
        /// </summary>
        /// <param name="userId">Người dùng sắp bị xoá</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task<IReadOnlyList<string>> GetStoredFileNamesAsync(Guid userId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Khóa mọi quỹ mà người dùng đang là chủ (<c>FOR UPDATE</c>, theo <c>Id</c> tăng dần), gồm cả quỹ đã xóa mềm, tới khi
        /// transaction kết thúc. Phải là câu đọc ĐẦU TIÊN trong transaction.
        /// </summary>
        /// <param name="userId">Người dùng sắp bị xoá</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns><c>Id</c> của các quỹ đã khóa</returns>
        Task<IReadOnlyList<Guid>> LockOwnedFundsAsync(Guid userId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Khóa dòng tài khoản của nhiều người (<c>FOR UPDATE</c>, theo <c>Id</c> tăng dần) tới khi transaction kết thúc. Gọi SAU khi khóa quỹ: mọi
        /// nơi cùng khóa theo thứ tự quỹ rồi tới tài khoản thì không khóa chéo nhau.
        /// </summary>
        /// <param name="userIds">Các tài khoản cần khóa, trùng nhau cũng được</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>Các tài khoản còn tồn tại, không theo dõi thay đổi</returns>
        Task<IReadOnlyList<UserEntity>> LockUsersAsync(IEnumerable<Guid> userIds, CancellationToken cancellationToken = default);

        /// <summary>
        /// Người dùng có đang là chủ của quỹ nào (chưa xóa) mà còn thành viên KHÁC đang nối tài khoản không. Người chỉ có tên và người
        /// đã xóa tài khoản không tính. Gọi sau <see cref="LockOwnedFundsAsync"/>.
        /// </summary>
        /// <param name="userId">Người dùng sắp bị xoá</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task<bool> HasOwnedFundWithOtherAccountsAsync(Guid userId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Gỡ tài khoản khỏi mọi dòng thành viên quỹ: chép lại họ tên lần cuối (cắt cho vừa cột), <c>UserId</c> = null, ghi <c>AccountDeletedAt</c>.
        /// Lịch sử trỏ tới dòng thành viên nên không đổi.
        /// </summary>
        /// <param name="userId">Người dùng bị xoá</param>
        /// <param name="now">Thời điểm xóa, UTC</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>false = không còn tài khoản này, không ghi gì</returns>
        Task<bool> DetachMembersAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default);

        /// <summary>
        /// Xóa cứng MỌI quỹ người dùng còn làm chủ, gồm quỹ đã xóa mềm; thành viên, nhật ký và dữ liệu thu chi mất theo ở DB.
        /// Không kiểm quỹ còn người khác hay không: nơi gọi phải chuyển chủ hoặc từ chối trước.
        /// </summary>
        /// <param name="userId">Người dùng bị xoá</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns><c>Id</c> của các quỹ đã xóa, để dọn ảnh sau khi commit</returns>
        Task<IReadOnlyList<Guid>> DeleteOwnedFundsAsync(Guid userId, CancellationToken cancellationToken = default);

        /// <summary>
        /// Xóa refresh token rồi xóa dòng AspNetUsers (role / login / token / claim của Identity tự cascade). Còn sót quỹ đang làm chủ hoặc dòng
        /// thành viên → DB từ chối.
        /// </summary>
        /// <param name="userId">Người dùng bị xoá</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>true nếu đã xoá dòng người dùng (false = không còn tài khoản này)</returns>
        Task<bool> DeleteUserAsync(Guid userId, CancellationToken cancellationToken = default);
    }
}
