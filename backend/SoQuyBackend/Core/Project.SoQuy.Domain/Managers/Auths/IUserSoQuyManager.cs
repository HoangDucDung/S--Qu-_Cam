using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Models.Auths;

namespace Project.SoQuy.Domain.Managers.Auths
{
    /// <summary>
    /// Nghiệp vụ miền người dùng (bọc UserManager của ASP.NET Identity): tìm, tạo người dùng, cập nhật hồ sơ
    /// </summary>
    public interface IUserSoQuyManager
    {
        /// <summary>
        /// <c>sub</c> Apple đã nối với tài khoản; <c>null</c> khi chưa nối. Không ghi dữ liệu.
        /// </summary>
        Task<string?> GetAppleSubjectAsync(UserEntity user);

        /// <summary>
        /// Lấy thông tin người dùng theo ID
        /// </summary>
        /// <param name="userId"></param>
        /// <returns></returns>
        public Task<UserEntity?> FindByIdAsync(Guid userId);

        /// <summary>
        /// Tìm tài khoản của một danh tính Google / Apple: theo <c>sub</c>, rồi theo email đã xác minh khớp tài khoản đã xác thực
        /// email và chưa có nhà cung cấp này — khi đó NỐI thêm cách đăng nhập (Identity lưu ngay).
        /// </summary>
        /// <returns>Tài khoản, hoặc <c>null</c> khi là người mới</returns>
        /// <exception cref="Libs.Exceptions.BusinessException">1007 khi Identity từ chối nối</exception>
        /// <exception cref="Libs.Exceptions.DuplicateKeyException">Yêu cầu khác vừa nối cùng danh tính — gọi lại là thấy</exception>
        Task<UserEntity?> FindOrLinkAsync(ExternalIdentity identity);

        /// <summary>
        /// Tạo tài khoản mới: tên, email nếu đã xác minh và chưa ai dùng, đồng ý điều khoản hiện hành (giờ máy chủ), cách đăng nhập,
        /// role Customer. Email đang ở tài khoản cũ chưa xác thực → gỡ khỏi tài khoản đó. Identity lưu nhiều lần nên nơi gọi phải
        /// mở transaction và kiểm phiên bản điều khoản trước.
        /// </summary>
        /// <exception cref="Libs.Exceptions.BusinessException">101 tên trống; 1007 khi Identity từ chối</exception>
        /// <exception cref="Libs.Exceptions.DuplicateKeyException">Yêu cầu khác vừa tạo cùng danh tính hoặc email</exception>
        Task<UserEntity> CreateFromExternalAsync(ExternalIdentity identity, string fullName);

        /// <summary>
        /// Cập nhật thông tin chung: họ tên (bắt buộc) và số điện thoại (null / rỗng = xoá).
        /// Số điện thoại được chuẩn hoá về dạng <c>0xxxxxxxxx</c> và không được trùng tài khoản khác
        /// (để sau này đăng nhập bằng số điện thoại).
        /// </summary>
        Task UpdateProfileAsync(UserEntity user, string fullName, string? phoneNumber, CancellationToken cancellationToken = default);

        /// <summary>
        /// Đặt ảnh đại diện tự tải lên: gán khoá tệp + URL công khai, cập nhật <c>UpdatedAt</c>, Identity tự lưu.
        /// KHÔNG xoá tệp cũ (service làm sau khi lưu thành công). Lưu lỗi → <see cref="Libs.Exceptions.BusinessException"/>.
        /// </summary>
        /// <param name="user">Người dùng đang đăng nhập (đã tải từ DB, đang được track)</param>
        /// <param name="storedFileName">Khoá tệp trả về từ <c>IFileStorage.SaveAsync</c></param>
        /// <param name="avatarUrl">Đường dẫn công khai của tệp</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task SetAvatarAsync(UserEntity user, string storedFileName, string avatarUrl, CancellationToken cancellationToken = default);

        /// <summary>
        /// Ghi nhận người dùng đồng ý văn bản pháp lý: đặt phiên bản + thời điểm (giờ máy chủ), Identity tự lưu.
        /// Không kiểm tra phiên bản — service kiểm tra trước. Lưu lỗi → <see cref="Libs.Exceptions.BusinessException"/>.
        /// </summary>
        /// <param name="user">Người dùng đang đăng nhập (đã tải từ DB, đang được track)</param>
        /// <param name="version">Phiên bản hiện hành đã được service xác nhận</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task AcceptLegalAsync(UserEntity user, string version, CancellationToken cancellationToken = default);
    }
}
