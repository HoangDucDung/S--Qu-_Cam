using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Models.Auths;

namespace Project.SoQuy.Domain.Managers.Auths
{
    /// <summary>
    /// Nghiệp vụ miền người dùng (bọc UserManager của ASP.NET Identity): tìm, tạo người dùng, kiểm / đặt mật khẩu
    /// </summary>
    public interface IUserSoQuyManager
    {
        Task<string?> GetAppleSubjectAsync(UserEntity user);


        /// <summary>
        /// Lấy thông tin người dùng theo ID
        /// </summary>
        /// <param name="userId"></param>
        /// <returns></returns>
        public Task<UserEntity?> FindByIdAsync(Guid userId);

        /// <summary>
        /// Tạo người dùng mới (email / mật khẩu hoặc Google), gán mã người dùng + role Customer, lưu qua Identity.
        /// Email đã đăng ký → 1006; tên người dùng sai dạng → 1017, đã dùng → 1016; mật khẩu không đạt quy tắc → 1010.
        /// <c>AcceptedLegalVersion</c> đúng phiên bản hiện hành → lưu luôn phiên bản + thời điểm đồng ý.
        /// </summary>
        /// <param name="registerUser"></param>
        /// <param name="cancellationToken"></param>
        /// <returns></returns>
        Task<UserEntity?> CreateDataUser(RegisterUser registerUser, CancellationToken cancellationToken = default);

        /// <summary>
        /// Lấy thông tin người dùng dựa trên email.
        /// </summary>
        /// <param name="email"></param>
        /// <returns></returns>
        public Task<UserEntity?> FindByEmailAsync(string email);

        /// <summary>
        /// Tìm người dùng theo email (chuỗi có '@') hoặc theo tên người dùng.
        /// </summary>
        public Task<UserEntity?> FindByEmailOrUserNameAsync(string identifier);

        /// <summary>
        /// Tài khoản đã có mật khẩu chưa (tài khoản tạo bằng Google thì chưa).
        /// </summary>
        Task<bool> HasPasswordAsync(UserEntity user);

        /// <summary>
        /// Kiểm tra mật khẩu (không đăng nhập, không khoá tài khoản).
        /// </summary>
        Task<bool> CheckPasswordAsync(UserEntity user, string password);

        /// <summary>
        /// Đổi mật khẩu (đã có mật khẩu) hoặc đặt mật khẩu lần đầu (<paramref name="currentPassword"/> = null).
        /// Trả danh sách lỗi của Identity (rỗng = thành công).
        /// </summary>
        Task<IReadOnlyList<string>> SetPasswordAsync(UserEntity user, string? currentPassword, string newPassword);

        /// <summary>
        /// Đặt lại mật khẩu không cần mật khẩu cũ (quên mật khẩu), chạy được cả khi tài khoản chưa có mật khẩu
        /// (Google). Đánh dấu email đã xác thực (người dùng vừa chứng minh sở hữu email). Lưu ngay qua Identity; đổi
        /// security stamp → mã OTP vừa dùng hết hiệu lực. Trả danh sách lỗi của Identity (rỗng = thành công).
        /// </summary>
        Task<IReadOnlyList<string>> ResetPasswordAsync(UserEntity user, string newPassword);

        /// <summary>
        /// Cập nhật thông tin chung: họ tên (bắt buộc) và số điện thoại (null / rỗng = xoá).
        /// Số điện thoại được chuẩn hoá về dạng <c>0xxxxxxxxx</c> và không được trùng tài khoản khác
        /// (để sau này lấy lại mật khẩu / đăng nhập bằng số điện thoại).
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
