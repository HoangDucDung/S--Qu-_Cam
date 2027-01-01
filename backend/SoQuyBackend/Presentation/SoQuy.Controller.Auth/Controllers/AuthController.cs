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
        /// Không tạo tài khoản. Chưa có tài khoản → 200 với `requiresRegistration = true`, token rỗng, kèm tên và email gợi ý; app hỏi
        /// xác nhận rồi gọi `register/google`.
        ///
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 107, 108 | — | Thiếu token hoặc token quá dài (400) |
        /// | 1002 | InvalidToken | Token sai chữ ký, hết hạn hoặc cấp cho ứng dụng khác (401) |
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
        /// App gửi identity token và nonce gốc (Apple nhận bản băm SHA-256 hex). Không tạo tài khoản, trả `requiresRegistration` như Google.
        ///
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 107, 108 | — | Thiếu token hoặc trường quá dài (400) |
        /// | 1002 | InvalidToken | Token sai chữ ký / aud / hạn / nonce (401) |
        /// | 1024 | AccountSuspended | Tài khoản bị khoá (401) |
        /// | 1025 | ExternalProviderUnavailable | Không kết nối được Apple (503) |
        /// </remarks>
        /// <param name="dto">Identity token và nonce gốc</param>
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
        /// Xác nhận tạo tài khoản bằng Google
        /// </summary>
        /// <remarks>
        /// Gọi khi người dùng đã xác nhận tên và đồng ý điều khoản. Gửi lại đúng ID token của bước đăng nhập. Gọi lặp lại trả về cùng
        /// một tài khoản, không ghi đè tên hay thời điểm đồng ý.
        ///
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 107, 108 | — | Thiếu hoặc quá dài token / họ tên / phiên bản điều khoản (400) |
        /// | 1002 | InvalidToken | Token sai hoặc đã hết hạn, đăng nhập lại từ đầu (401) |
        /// | 1007 | RegistrationFailed | Không tạo được tài khoản (422) |
        /// | 1024 | AccountSuspended | Tài khoản bị khoá (401) |
        /// | 1025 | ExternalProviderUnavailable | Không kết nối được Google (503) |
        /// | 3131 | LegalVersionOutdated | Điều khoản đã đổi, tải bản mới và hỏi lại (409) |
        /// </remarks>
        /// <param name="dto">ID token, họ tên, phiên bản điều khoản</param>
        /// <param name="cancellationToken"></param>
        [HttpPost("register/google")]
        [AllowAnonymous]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> RegisterGoogle([FromBody] RegisterGoogleDto dto, CancellationToken cancellationToken = default)
        {
            return Ok(await AuthService.RegisterGoogleAsync(dto, cancellationToken));
        }

        /// <summary>
        /// Xác nhận tạo tài khoản bằng Apple
        /// </summary>
        /// <remarks>
        /// Như `register/google`, kèm nonce gốc của bước đăng nhập.
        ///
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 107, 108 | — | Thiếu hoặc quá dài token / nonce / họ tên / phiên bản điều khoản (400) |
        /// | 1002 | InvalidToken | Token sai hoặc đã hết hạn, đăng nhập lại từ đầu (401) |
        /// | 1007 | RegistrationFailed | Không tạo được tài khoản (422) |
        /// | 1024 | AccountSuspended | Tài khoản bị khoá (401) |
        /// | 1025 | ExternalProviderUnavailable | Không kết nối được Apple (503) |
        /// | 3131 | LegalVersionOutdated | Điều khoản đã đổi, tải bản mới và hỏi lại (409) |
        /// </remarks>
        /// <param name="dto">Identity token, nonce, họ tên, phiên bản điều khoản</param>
        /// <param name="cancellationToken"></param>
        [HttpPost("register/apple")]
        [AllowAnonymous]
        [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> RegisterApple([FromBody] RegisterAppleDto dto, CancellationToken cancellationToken = default)
        {
            return Ok(await AuthService.RegisterAppleAsync(dto, cancellationToken));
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
