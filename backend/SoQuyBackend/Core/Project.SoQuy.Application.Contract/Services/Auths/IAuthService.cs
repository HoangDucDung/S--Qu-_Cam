using Project.SoQuy.Application.Contract.DTOs.Auths;

namespace Project.SoQuy.Application.Contract.Services.Auths
{
    /// <summary>
    /// Nghiệp vụ tài khoản: đăng ký, đăng nhập (mật khẩu / Google / 2FA), xác thực email, làm mới token, đăng xuất, đổi mật khẩu
    /// </summary>
    public interface IAuthService
    {
        /// <summary>
        /// Đăng ký tài khoản người dùng mới, gán vai trò mặc định (Customer) và gửi mã xác thực email.
        /// </summary>
        /// <param name="registerDto"></param>
        /// <param name="cancellationToken"></param>
        Task<AuthResponseDto> RegisterAsync(RegisterDto registerDto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Đăng nhập tài khoản bằng Email và Mật khẩu. Hỗ trợ trả về yêu cầu xác thực hai lớp (2FA) nếu tài khoản đã bật tính năng này.
        /// </summary>
        /// <param name="loginDto"></param>
        Task<AuthResponseDto> LoginAsync(LoginDto loginDto);

        /// <summary>
        /// Đăng nhập tài khoản bằng Google OAuth2. Nhận token từ Google, xác thực và trả về JWT token truy cập nếu hợp lệ.
        /// </summary>
        /// <param name="loginGoogleDto"></param>
        /// <param name="CancellationToken"></param>
        /// <returns></returns>
        Task<AuthResponseDto> LoginGoogleAsync(LoginGoogleDto loginGoogleDto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Đăng nhập bằng Apple (Sign in with Apple), cùng ý tưởng với Google: kiểm identity token (chữ ký, aud, hạn,
        /// nonce) → tìm tài khoản theo email trong token, chưa có thì TẠO mới (email coi như đã xác thực, không mật khẩu,
        /// họ tên lấy từ <see cref="LoginAppleDto.FullName"/>) → cấp cặp access / refresh token.
        /// Lỗi: 1002 token rỗng / sai / thiếu email (401); 1007 tạo tài khoản thất bại.
        /// </summary>
        Task<AuthResponseDto> LoginAppleAsync(LoginAppleDto loginAppleDto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Xác thực email bằng mã OTP gửi khi đăng ký rồi ĐĂNG NHẬP LUÔN: cấp cặp access / refresh token như đăng nhập
        /// (mã OTP đã chứng minh người dùng sở hữu email). Tài khoản bật 2FA → chỉ xác thực, không cấp token
        /// (<c>AccessToken</c> rỗng) — app chuyển về màn đăng nhập.
        /// </summary>
        /// <param name="dto">Email + mã OTP 6 số</param>
        /// <returns>Token đăng nhập (rỗng nếu tài khoản bật 2FA)</returns>
        /// <exception cref="AuthException">1003 khi không có tài khoản, 1002 khi mã sai / hết hạn</exception>
        Task<AuthResponseDto> VerifyEmailAsync(VerifyEmailDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Gửi lại mã xác thực email cho người dùng chưa xác thực.
        /// </summary>
        /// <param name="email"></param>
        /// <param name="cancellationToken"></param>
        Task ResendVerificationEmailAsync(string email, CancellationToken cancellationToken = default);

        /// <summary>
        /// Bắt đầu quy trình kích hoạt xác thực hai lớp (2FA) cho người dùng bằng cách tạo và gửi mã xác nhận qua Email.
        /// </summary>
        /// <param name="userId"></param>
        Task Enable2FAAsync(Guid userId);

        /// <summary>
        /// Xác nhận mã OTP để chính thức kích hoạt tính năng xác thực hai lớp (2FA) cho tài khoản người dùng.
        /// </summary>
        /// <param name="userId"></param>
        /// <param name="dto"></param>
        Task ConfirmEnable2FAAsync(Guid userId, ConfirmEnable2FADto dto);

        /// <summary>
        /// Xác thực mã OTP 2FA trong quá trình đăng nhập để hoàn tất và cấp JWT token truy cập cho người dùng.
        /// </summary>
        /// <param name="dto"></param>
        /// <param name="cancellationToken"></param>
        /// <returns></returns>
        Task<AuthResponseDto> Verify2FALoginAsync(Verify2FALoginDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Làm mới cặp AccessToken + RefreshToken bằng Token Rotation.
        /// Token cũ bị thu hồi, cặp token mới được cấp.
        /// Nếu phát hiện reuse attack → thu hồi toàn bộ token của user và trả về 401.
        /// </summary>
        /// <param name="dto">Thông tin refresh token và userId</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>Cặp AccessToken + RefreshToken mới cùng thông tin user</returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">Khi token không hợp lệ, hết hạn, userId không khớp hoặc reuse attack</exception>
        Task<AuthResponseDto> RefreshTokenAsync(RefreshTokenRequestDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Đăng xuất bằng cách thu hồi RefreshToken của thiết bị hiện tại.
        /// Idempotent — không throw nếu token không tồn tại.
        /// </summary>
        /// <param name="dto">Thông tin refresh token cần thu hồi</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task LogoutAsync(RefreshTokenRequestDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Đổi mật khẩu của người đang đăng nhập. Tài khoản chưa có mật khẩu (Google) → đặt mật khẩu lần đầu,
        /// không cần mật khẩu hiện tại. Phiên đăng nhập hiện tại giữ nguyên.
        /// </summary>
        Task ChangePasswordAsync(Guid userId, ChangePasswordDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Quên mật khẩu — bước 1: email có tài khoản → gửi mã OTP 6 số (đặt lại bộ đếm nhập sai).
        /// Email chưa đăng ký → kết thúc êm, KHÔNG gửi gì (không lộ email nào có tài khoản).
        /// </summary>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">101 email trống, 1021 không gửi được email</exception>
        Task RequestPasswordResetAsync(ForgotPasswordDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Quên mật khẩu — bước 2: mã đúng → sinh mật khẩu ngẫu nhiên, đặt cho tài khoản (email coi như đã
        /// xác thực), thu hồi MỌI refresh token, gửi mật khẩu mới qua email kèm lời khuyên vào Hồ sơ → Đổi mật khẩu.
        /// Mật khẩu đã đổi TRƯỚC khi gửi email → gửi lỗi thì người dùng làm lại luồng.
        /// </summary>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">
        /// 1022 mã sai / hết hạn / email không có tài khoản, 1023 sai quá 5 lần, 1009 Identity từ chối mật khẩu, 1021 không gửi được email
        /// </exception>
        Task ResetPasswordWithCodeAsync(ResetPasswordWithCodeDto dto, CancellationToken cancellationToken = default);
    }
}
