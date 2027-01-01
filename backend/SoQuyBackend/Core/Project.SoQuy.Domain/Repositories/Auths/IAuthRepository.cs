
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Repositories.Base;

namespace Project.SoQuy.Domain.Repositories.Auths
{
    /// <summary>
    /// Truy vấn bảng người dùng: mã người dùng, email đã xác thực, lấy theo danh sách Id
    /// </summary>
    public interface IAuthRepository : IRepositoryBase<UserEntity>
    {
        /// <summary>
        /// Tìm người dùng ĐÃ XÁC THỰC email theo email chuẩn hoá (NormalizedEmail của Identity)
        /// </summary>
        Task<UserEntity?> FindByConfirmedEmailAsync(string normalizedEmail, CancellationToken cancellationToken = default);

        /// <summary>
        /// Lấy nhiều người dùng theo Id (không theo dõi thay đổi)
        /// </summary>
        Task<List<UserEntity>> GetByIdsAsync(IEnumerable<Guid> userIds, CancellationToken cancellationToken = default);

        /// <summary>
        /// Khoá tài khoản: bật khoá vĩnh viễn (<c>LockoutEnd</c>), đổi SecurityStamp, xoá mọi refresh token.
        /// Xoá refresh token chạy ngay (tham gia transaction đang mở); thay đổi trên bản ghi người dùng
        /// được lưu ở lần <c>CommitAsync</c> tiếp theo.
        /// </summary>
        /// <returns><c>false</c> khi không có người dùng này.</returns>
        Task<bool> SuspendAsync(Guid userId, DateTime now, CancellationToken cancellationToken = default);
    }
}
