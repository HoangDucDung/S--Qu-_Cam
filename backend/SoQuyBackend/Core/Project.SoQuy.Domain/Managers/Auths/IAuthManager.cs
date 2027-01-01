using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Models.Auths;
using Microsoft.AspNetCore.Identity;

namespace Project.SoQuy.Domain.Managers.Auths
{
    /// <summary>
    /// Nghiệp vụ miền xác thực (bọc ASP.NET Identity): phát JWT, mã 2FA / mã xác thực email, kiểm mật khẩu khi đăng nhập
    /// </summary>
    public interface IAuthManager
    {
        /// <summary>
        /// Tạo JWT token từ thông tin user. Tài khoản đang bị khoá (<c>LockoutEnd</c> trong tương lai) → 1024.
        /// </summary>
        /// <param name="user"></param>
        /// <returns></returns>
        Task<InfoToken> GenerateJwtToken(UserEntity user);

        /// <summary>
        /// Tạo mã xác thực hai lớp (2FA) cho người dùng dựa trên token provider (ví dụ: "Email").
        /// </summary>
        /// <param name="user"></param>
        /// <param name="tokenProvider"></param>
        /// <returns></returns>
        Task<string> GenerateTwoFactorTokenAsync(UserEntity user, string tokenProvider = "email");

        /// <summary>
        /// Verify mã xác thực hai lớp (2FA) do người dùng cung cấp dựa trên token provider. 
        /// Trả về true nếu mã hợp lệ, ngược lại trả về false.
        /// </summary>
        /// <param name="user"></param>
        /// <param name="tokenProvider"></param>
        /// <param name="token"></param>
        /// <returns></returns>
        public Task VerifyTwoFactorTokenAsync(UserEntity user, string token, string tokenProvider = "email");

        /// <summary>
        /// Kích hoạt tài khoản người dùng theo email
        /// </summary>
        /// <param name="user"></param>
        /// <param name="provider"></param>
        /// <param name="token"></param>
        /// <returns></returns>
        public Task ActiveAccountByEmailAsync(UserEntity user, string token, string provider = "email");

        /// <summary>
        /// Bật/tắt tính năng xác thực hai lớp (2FA) cho tài khoản người dùng.
        /// </summary>
        /// <param name="user"></param>
        /// <param name="enabled"></param>
        /// <returns></returns>
        public Task SetTwoFactorEnabledAsync(UserEntity user, bool enabled);

        /// <summary>
        /// Kiểm tra mật khẩu của người dùng và thực hiện đăng nhập.
        /// Trả về kết quả đăng nhập (thành công, khóa tài khoản, yêu cầu 2FA, v.v.).
        /// Tài khoản bị khoá và mật khẩu đúng → ném <c>AuthException</c> 1024; mật khẩu sai → trả kết quả thất bại như thường.
        /// </summary>
        /// <param name="user"></param>
        /// <param name="password"></param>
        /// <param name="lockoutOnFailure"></param>
        /// <returns></returns>
        public Task<SignInResult> CheckPasswordSignInAsync(UserEntity user, string password, bool lockoutOnFailure);

        /// <summary>
        /// Sinh mã OTP 6 số đặt lại mật khẩu — provider "Email", mục đích riêng (không dùng lẫn với mã 2FA /
        /// xác thực email). Đặt lại bộ đếm nhập sai về 0 (lưu ngay qua Identity).
        /// </summary>
        Task<string> GeneratePasswordResetCodeAsync(UserEntity user);

        /// <summary>
        /// Kiểm tra mã đặt lại mật khẩu. Đúng → xoá bộ đếm nhập sai. Sai → tăng bộ đếm → 1022; sai tới lần thứ
        /// <c>PasswordResetConstants.MaxFailedAttempts</c> → huỷ mã đang hiệu lực (đổi security stamp) → 1023.
        /// KHÔNG dùng lockout của Identity (không khoá đăng nhập của chủ tài khoản).
        /// </summary>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">1022, 1023 (HTTP 422)</exception>
        Task VerifyPasswordResetCodeAsync(UserEntity user, string code);
    }
}
