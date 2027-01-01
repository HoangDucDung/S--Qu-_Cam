using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SoQuy.Controller.Base.Controllers;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Contract.Services.Auths;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;

namespace SoQuy.Controller.Auth.Controllers
{
    [AllowAnonymous]
    public class AuthController(ILazyloadProvider lazyloadProvider) : SoQuyBaseController<AuthController>(lazyloadProvider)
    {
        private IAuthService AuthService => _lazyloadProvider.LazyGetRequiredService<IAuthService>();

        /// <summary>
        /// Đăng ký tài khoản mới
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1006 | AccountAlreadyExists | Email đã được đăng ký |
        /// | 1007 | RegistrationFailed | Tạo tài khoản thất bại |
        /// | 1008 | CreateTokenFailer | Tạo mã xác thực email thất bại |
        /// </remarks>
        /// <param name="registerDto">Thông tin đăng ký (Email, Password, FullName)</param>
        /// <param name="cancellationToken"></param>
        /// <returns>JWT token và thông tin user</returns>
        /// <response code="200">Đăng ký thành công, trả về token</response>
        /// <response code="422">Dữ liệu không hợp lệ hoặc email đã tồn tại</response>
        [HttpPost("register")]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> Register([FromBody] RegisterDto registerDto, CancellationToken cancellationToken = default)
        {
            var result = await AuthService.RegisterAsync(registerDto, cancellationToken);
            return Ok(result);
        }

        /// <summary>
        /// Đăng nhập
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1000 | InvalidCredentials | Sai email hoặc mật khẩu |
        /// | 1001 | EmailNotConfirmed | Email chưa được xác thực |
        /// | 1008 | CreateTokenFailer | Tạo mã 2FA thất bại (khi tài khoản bật 2FA) |
        /// </remarks>
        /// <param name="loginDto">Thông tin đăng nhập (Email, Password)</param>
        /// <returns>JWT token và thông tin user</returns>
        /// <response code="200">Đăng nhập thành công, trả về token</response>
        /// <response code="401">Email hoặc mật khẩu không đúng</response>
        [HttpPost("login")]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> Login([FromBody] LoginDto loginDto)
        {
            var result = await AuthService.LoginAsync(loginDto);
            return Ok(result);
        }

        /// <summary>
        /// Đăng nhập với google
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1002 | InvalidToken | Google token rỗng hoặc không hợp lệ |
        /// | 1007 | RegistrationFailed | Tạo tài khoản Google mới thất bại |
        /// </remarks>
        /// <param name="loginGoogle">Thông tin đăng nhập (Email, Password)</param>
        /// <param name="cancellationToken"></param>
        /// <returns>JWT token và thông tin user</returns>
        /// <response code="200">Đăng nhập thành công, trả về token</response>
        /// <response code="401">Email hoặc mật khẩu không đúng</response>
        [HttpPost("login/google")]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> LoginGoogle([FromBody] LoginGoogleDto loginGoogle, CancellationToken cancellationToken = default)
        {
            var result = await AuthService.LoginGoogleAsync(loginGoogle, cancellationToken);
            return Ok(result);
        }

        /// <summary>
        /// Đăng nhập với Apple (Sign in with Apple)
        /// </summary>
        /// <remarks>
        /// App gửi identity token Apple trả về, nonce gốc (Apple nhận bản băm SHA-256 hex) và họ tên (chỉ có ở lần
        /// đầu). Chưa có tài khoản với email trong token → tạo mới, như đăng nhập Google.
        ///
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1002 | InvalidToken | Token Apple rỗng, sai chữ ký / aud / hạn / nonce, hoặc không có email |
        /// | 1007 | RegistrationFailed | Tạo tài khoản Apple mới thất bại |
        /// </remarks>
        /// <param name="loginApple">Identity token, nonce, họ tên, phiên bản điều khoản</param>
        /// <param name="cancellationToken"></param>
        /// <returns>JWT token và thông tin user</returns>
        /// <response code="200">Đăng nhập thành công, trả về token</response>
        /// <response code="401">Token Apple không hợp lệ</response>
        [HttpPost("login/apple")]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> LoginApple([FromBody] LoginAppleDto loginApple, CancellationToken cancellationToken = default)
        {
            var result = await AuthService.LoginAppleAsync(loginApple, cancellationToken);
            return Ok(result);
        }
        /// <summary>
        /// Xác thực email sau khi đăng ký và đăng nhập luôn (trả cặp token như <c>/auth/login</c>)
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1003 | AccountNotFound | Tài khoản không tồn tại |
        /// | 1002 | InvalidToken | Mã xác thực không hợp lệ hoặc đã hết hạn |
        /// </remarks>
        [HttpPost("verify-email")]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> VerifyEmail([FromBody] VerifyEmailDto dto, CancellationToken cancellationToken = default)
        {
            // Xác thực xong cấp token luôn (đăng nhập ngay sau đăng ký); tài khoản bật 2FA → token rỗng
            return Ok(await AuthService.VerifyEmailAsync(dto, cancellationToken));
        }

        /// <summary>
        /// Gửi lại mã xác thực email
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1003 | AccountNotFound | Tài khoản không tồn tại |
        /// | 1002 | InvalidToken | Email đã được xác thực trước đó |
        /// | 1008 | CreateTokenFailer | Tạo mã xác thực mới thất bại |
        /// | 108 | FieldTooLong | Email quá 256 ký tự (400) |
        /// </remarks>
        [HttpPost("resend-verification-email")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> ResendVerificationEmail([FromBody, Display(Name = "Email"), MaxLength(UserFieldConstants.EmailMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)] string email, CancellationToken cancellationToken = default)
        {
            await AuthService.ResendVerificationEmailAsync(email, cancellationToken);
            return Ok(new { Message = "Mã xác thực mới đã được gửi." });
        }

        /// <summary>
        /// Xác thực đăng nhập 2FA
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1003 | AccountNotFound | Tài khoản không tồn tại |
        /// | 1002 | InvalidToken | Mã OTP không hợp lệ hoặc đã hết hạn |
        /// </remarks>
        [HttpPost("verify-2fa-login")]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> Verify2FALogin([FromBody] Verify2FALoginDto dto, CancellationToken cancellationToken = default)
        {
            var result = await AuthService.Verify2FALoginAsync(dto, cancellationToken);
            return Ok(result);
        }

        /// <summary>
        /// Gửi mã kích hoạt 2FA (yêu cầu đăng nhập)
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1003 | AccountNotFound | Tài khoản không tồn tại |
        /// | 1008 | CreateTokenFailer | Tạo mã 2FA thất bại |
        /// </remarks>
        [HttpPost("enable-2fa")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> Enable2FA()
        {
            await AuthService.Enable2FAAsync(UserContext.UserId);
            return Ok(new { Message = "Mã xác nhận đã được gửi đến email của bạn." });
        }

        /// <summary>
        /// Xác nhận mã và bật 2FA (yêu cầu đăng nhập)
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1003 | AccountNotFound | Tài khoản không tồn tại |
        /// | 1002 | InvalidToken | Mã OTP không hợp lệ hoặc đã hết hạn |
        /// </remarks>
        [HttpPost("confirm-enable-2fa")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> ConfirmEnable2FA([FromBody] ConfirmEnable2FADto dto)
        {
            await AuthService.ConfirmEnable2FAAsync(UserContext.UserId, dto);
            return Ok(new { Message = "Xác thực 2 bước đã được bật thành công." });
        }

        /// <summary>
        /// Làm mới cặp AccessToken + RefreshToken (Token Rotation).
        /// Token cũ bị thu hồi, cặp token mới được cấp.
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1011 | RefreshTokenExpired | Refresh token đã hết hạn |
        /// | 1012 | RefreshTokenRevoked | Refresh token không hợp lệ hoặc đã bị thu hồi |
        /// | 1013 | RefreshTokenReuseDetected | Phát hiện tái sử dụng token, toàn bộ session bị thu hồi |
        /// | 1015 | RefreshTokenAccessTokenMismatch | AccessToken không khớp với RefreshToken |
        /// </remarks>
        /// <param name="dto">RefreshToken, AccessToken và DeviceName</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Cặp AccessToken + RefreshToken mới cùng thông tin user</returns>
        /// <response code="200">Làm mới token thành công</response>
        /// <response code="401">Token không hợp lệ, hết hạn, userId không khớp hoặc reuse attack</response>
        [HttpPost("refresh-token")]
        [AllowAnonymous]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> RefreshToken([FromBody] RefreshTokenRequestDto dto, CancellationToken cancellationToken = default)
        {
            var result = await AuthService.RefreshTokenAsync(dto, cancellationToken);
            return Ok(result);
        }

        /// <summary>
        /// Đổi mật khẩu (yêu cầu đăng nhập). Tài khoản Google chưa có mật khẩu → đặt lần đầu (bỏ trống CurrentPassword).
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1003 | AccountNotFound | Tài khoản không tồn tại |
        /// | 1010 | InvalidPassword | Mật khẩu mới không hợp lệ / trùng mật khẩu cũ (422) |
        /// | 1018 | CurrentPasswordIncorrect | Mật khẩu hiện tại không đúng (422) |
        /// </remarks>
        [HttpPost("change-password")]
        [Authorize]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordDto dto, CancellationToken cancellationToken = default)
        {
            await AuthService.ChangePasswordAsync(UserContext.UserId, dto, cancellationToken);
            return Ok();
        }

        /// <summary>
        /// Quên mật khẩu — bước 1: gửi mã OTP 6 số tới email. Luôn trả 200 kể cả khi email chưa đăng ký
        /// (không lộ email nào có tài khoản). Mỗi lần gửi đặt lại bộ đếm nhập sai.
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 101 | ContentIsEmpty | Email trống (422) |
        /// | 1021 | EmailSendFailed | Không gửi được email (422) |
        /// </remarks>
        [HttpPost("forgot-password")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto dto, CancellationToken cancellationToken = default)
        {
            await AuthService.RequestPasswordResetAsync(dto, cancellationToken);
            return Ok(new { Message = "Nếu email đã đăng ký, mã xác nhận đã được gửi." });
        }

        /// <summary>
        /// Quên mật khẩu — bước 2: xác nhận mã; đúng → máy chủ đặt mật khẩu ngẫu nhiên, đăng xuất mọi thiết bị và gửi
        /// mật khẩu mới qua email (khuyên vào Hồ sơ → Đổi mật khẩu để đổi lại).
        /// </summary>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1022 | PasswordResetCodeInvalid | Mã sai / hết hạn / email không có tài khoản (422) |
        /// | 1023 | PasswordResetTooManyAttempts | Sai quá 5 lần — mã bị huỷ, phải gửi mã mới (422) |
        /// | 1009 | PasswordFailer | Không đặt được mật khẩu mới (422) |
        /// | 1021 | EmailSendFailed | Không gửi được email — mật khẩu ĐÃ đổi, làm lại luồng (422) |
        /// </remarks>
        [HttpPost("forgot-password/verify")]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> ResetPasswordWithCode([FromBody] ResetPasswordWithCodeDto dto, CancellationToken cancellationToken = default)
        {
            await AuthService.ResetPasswordWithCodeAsync(dto, cancellationToken);
            return Ok(new { Message = "Mật khẩu mới đã được gửi tới email của bạn." });
        }

        /// <summary>
        /// Đăng xuất — thu hồi RefreshToken của thiết bị hiện tại.
        /// </summary>
        /// <param name="dto">RefreshToken cần thu hồi</param>
        /// <param name="cancellationToken"></param>
        /// <response code="200">Đăng xuất thành công</response>
        /// <response code="401">Chưa đăng nhập hoặc token không hợp lệ</response>
        [HttpPost("logout")]
        [Authorize]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> Logout([FromBody] RefreshTokenRequestDto dto, CancellationToken cancellationToken = default)
        {
            await AuthService.LogoutAsync(dto, cancellationToken);
            return Ok();
        }
    }
}
