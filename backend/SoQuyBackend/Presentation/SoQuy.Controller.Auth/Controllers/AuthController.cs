using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SoQuy.Controller.Base.Controllers;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Contract.Services.Auths;
using Project.SoQuy.Libs.DependencyInjection;

namespace SoQuy.Controller.Auth.Controllers
{
    /// <summary>
    /// Đăng nhập và tạo tài khoản bằng Google / Apple, làm mới token, đăng xuất.
    /// Mở ẩn danh bằng <c>[AllowAnonymous]</c> trên TỪNG action, không đặt ở class.
    /// </summary>
    public class AuthController(ILazyloadProvider lazyloadProvider) : SoQuyBaseController<AuthController>(lazyloadProvider)
    {
        private IAuthService AuthService => _lazyloadProvider.LazyGetRequiredService<IAuthService>();

        /// <summary>
        /// Đăng nhập bằng Google
        /// </summary>
        /// <remarks>
        /// Một luồng cho người mới và người cũ. Chưa có tài khoản → tạo ngay (tên Google, trống thì "Thành viên mới"; ghi đồng ý điều
        /// khoản hiện hành) và trả `isNewAccount = true`. Người dùng đồng ý điều khoản bằng cách bấm tiếp tục ở màn đăng nhập.
        ///
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 107, 108 | — | Thiếu token hoặc token quá dài (400) |
        /// | 1002 | InvalidToken | Token sai chữ ký, hết hạn hoặc cấp cho ứng dụng khác (401) |
        /// | 1007 | RegistrationFailed | Không tạo được tài khoản (422) |
        /// | 1024 | AccountSuspended | Tài khoản bị khoá (401) |
        /// | 1025 | ExternalProviderUnavailable | Không kết nối được Google (503) |
        /// </remarks>
        /// <param name="dto">ID token của Google</param>
        /// <param name="cancellationToken"></param>
        [HttpPost("login/google")]
        [AllowAnonymous]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> LoginGoogle([FromBody] LoginGoogleDto dto, CancellationToken cancellationToken = default)
        {
            return Ok(await AuthService.LoginGoogleAsync(dto, cancellationToken));
        }

        /// <summary>
        /// Đăng nhập bằng Apple (iOS và Android)
        /// </summary>
        /// <remarks>
        /// App gửi identity token, nonce gốc (Apple nhận bản băm SHA-256 hex) và tên Apple đưa ở lần cấp quyền đầu nếu có. Tạo tài
        /// khoản khi chưa có như Google; tên lấy từ `fullName`, trống thì "Thành viên mới", không ghi đè tên của tài khoản đã có.
        ///
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 107, 108 | — | Thiếu token hoặc trường quá dài (400) |
        /// | 1002 | InvalidToken | Token sai chữ ký / aud / hạn / nonce (401) |
        /// | 1007 | RegistrationFailed | Không tạo được tài khoản (422) |
        /// | 1024 | AccountSuspended | Tài khoản bị khoá (401) |
        /// | 1025 | ExternalProviderUnavailable | Không kết nối được Apple (503) |
        /// </remarks>
        /// <param name="dto">Identity token, nonce gốc, tên Apple (tùy chọn)</param>
        /// <param name="cancellationToken"></param>
        [HttpPost("login/apple")]
        [AllowAnonymous]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> LoginApple([FromBody] LoginAppleDto dto, CancellationToken cancellationToken = default)
        {
            return Ok(await AuthService.LoginAppleAsync(dto, cancellationToken));
        }

        /// <summary>
        /// Apple gửi kết quả đăng nhập trên Android về đây; máy chủ chuyển tiếp về app
        /// </summary>
        /// <remarks>
        /// Luôn trả 302 về `AppleConfig:AppReturnUrl`, tham số sau dấu `#`: `state` và `id_token` (kèm `name` nếu có), hoặc
        /// `error=canceled` / `error=failed`. Không đăng nhập và không lưu gì; app gọi tiếp `login/apple` với nonce gốc.
        /// </remarks>
        /// <param name="form">Form Apple gửi: state, id_token, code, user, error</param>
        [HttpPost("login/apple/callback")]
        [AllowAnonymous]
        [Consumes("application/x-www-form-urlencoded")]
        [ProducesResponseType(StatusCodes.Status302Found)]
        public IActionResult AppleCallback([FromForm] IFormCollection form)
        {
            return Redirect(AuthService.BuildAppleAppRedirect(new AppleCallbackDto
            {
                State = form["state"],
                IdToken = form["id_token"],
                User = form["user"],
                Error = form["error"],
            }));
        }

        /// <summary>
        /// Làm mới cặp AccessToken + RefreshToken, giữ nguyên phiên của máy
        /// </summary>
        /// <remarks>
        /// App mất phản hồi được gửi lại token cũ, miễn là token mới chưa được dùng để làm mới.
        ///
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 107, 108 | — | Thiếu hoặc quá dài trường (400) |
        /// | 1003 | AccountNotFound | Tài khoản đã xoá (401) |
        /// | 1011 | RefreshTokenExpired | Refresh token đã hết hạn (401) |
        /// | 1012 | RefreshTokenRevoked | Refresh token không tồn tại hoặc đã thu hồi (401) |
        /// | 1013 | RefreshTokenReuseDetected | Dùng lại token cũ, phiên của máy này bị thu hồi (401) |
        /// | 1015 | RefreshTokenAccessTokenMismatch | AccessToken không khớp với RefreshToken (401) |
        /// | 1024 | AccountSuspended | Tài khoản bị khoá (401) |
        /// </remarks>
        /// <param name="dto">RefreshToken, AccessToken và DeviceName</param>
        /// <param name="cancellationToken"></param>
        [HttpPost("refresh-token")]
        [AllowAnonymous]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> RefreshToken([FromBody] RefreshTokenRequestDto dto, CancellationToken cancellationToken = default)
        {
            return Ok(await AuthService.RefreshTokenAsync(dto, cancellationToken));
        }

        /// <summary>
        /// Đăng xuất máy hiện tại — thu hồi cả phiên, máy khác không đổi
        /// </summary>
        /// <remarks>
        /// Ẩn danh vì app phải đăng xuất được cả khi access token hết hạn; refresh token là bằng chứng. Gọi lại hoặc token lạ vẫn 200.
        /// </remarks>
        /// <param name="dto">RefreshToken cần thu hồi</param>
        /// <param name="cancellationToken"></param>
        [HttpPost("logout")]
        [AllowAnonymous]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> Logout([FromBody] RefreshTokenRequestDto dto, CancellationToken cancellationToken = default)
        {
            await AuthService.LogoutAsync(dto, cancellationToken);
            return Ok();
        }
    }
}
