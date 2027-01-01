namespace Project.SoQuy.Domain.Repositories.Auths
{
    /// <summary>
    /// Xoá tài khoản: xoá CỨNG người dùng và mọi dữ liệu gắn với họ (hồ sơ, dữ liệu nghiệp vụ, phiên đăng nhập).
    /// Khác các thao tác xoá khác (xoá mềm) — người dùng yêu cầu xoá hẳn, không giữ lịch sử.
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
        /// Xoá cứng toàn bộ dữ liệu của người dùng rồi xoá chính tài khoản, theo thứ tự khoá ngoại: dữ liệu
        /// nghiệp vụ, refresh token, rồi dòng AspNetUsers (role / login / token / claim của Identity tự cascade). Dùng <c>ExecuteDeleteAsync</c> — chạy NGAY trong transaction đang mở,
        /// không cần <c>CommitAsync</c>; bỏ qua change tracker.
        /// </summary>
        /// <param name="userId">Người dùng bị xoá</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>true nếu đã xoá dòng người dùng (false = không còn tài khoản này)</returns>
        Task<bool> DeleteUserAndDataAsync(Guid userId, CancellationToken cancellationToken = default);
    }
}
