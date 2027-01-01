using Project.SoQuy.Application.Contract.DTOs.Auths;

namespace Project.SoQuy.Application.Contract.Services.Auths
{
    /// <summary>
    /// Nghiệp vụ tài khoản: đăng nhập và tạo tài khoản bằng Google / Apple, làm mới token, đăng xuất
    /// </summary>
    public interface IAuthService
    {
        /// <summary>
        /// Đăng nhập bằng Google. Tìm tài khoản theo <c>sub</c>, rồi theo email đã xác minh (khi đó nối thêm cách đăng nhập).
        /// KHÔNG tạo tài khoản: chưa có thì trả <c>RequiresRegistration</c> và không lưu gì.
        /// </summary>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">1002 token sai; 1024 tài khoản bị khoá</exception>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">1025 (503) không kết nối được Google</exception>
        Task<AuthResponseDto> LoginGoogleAsync(LoginGoogleDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Đăng nhập bằng Apple, cùng quy tắc với <see cref="LoginGoogleAsync"/>. Nếu token có nonce thì phải kèm nonce gốc.
        /// </summary>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">1002 token sai; 1024 tài khoản bị khoá</exception>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">1025 (503) không kết nối được Apple</exception>
        Task<AuthResponseDto> LoginAppleAsync(LoginAppleDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Người dùng xác nhận tên và điều khoản → tạo tài khoản Google trong một transaction rồi đăng nhập luôn.
        /// Gọi lại khi đã có tài khoản → đăng nhập vào tài khoản đó, không ghi đè tên hay thời điểm đồng ý.
        /// </summary>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">1002 token sai; 1024 tài khoản bị khoá</exception>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">
        /// 3131 (409) điều khoản đã đổi; 1007 (422) không tạo được; 1025 (503) không kết nối được Google
        /// </exception>
        Task<AuthResponseDto> RegisterGoogleAsync(RegisterGoogleDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Như <see cref="RegisterGoogleAsync"/>, dành cho Apple.
        /// </summary>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">1002 token sai; 1024 tài khoản bị khoá</exception>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.BusinessException">
        /// 3131 (409) điều khoản đã đổi; 1007 (422) không tạo được; 1025 (503) không kết nối được Apple
        /// </exception>
        Task<AuthResponseDto> RegisterAppleAsync(RegisterAppleDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Dựng link mở lại app Android từ kết quả Apple gửi về. Không đăng nhập, không lưu, không ghi token vào log, không ném lỗi:
        /// dữ liệu thiếu hoặc sai → link mang <c>error=failed</c>, người dùng hủy → <c>error=canceled</c>.
        /// </summary>
        /// <returns><c>AppleConfig:AppReturnUrl</c> kèm tham số sau dấu <c>#</c></returns>
        string BuildAppleAppRedirect(AppleCallbackDto dto);

        /// <summary>
        /// Làm mới cặp token của một phiên. Gửi lại token cũ vì mất phản hồi vẫn được cấp cặp mới; dùng lại token đã qua hai lần
        /// làm mới → thu hồi riêng phiên đó.
        /// </summary>
        /// <param name="dto">Cặp refresh token + access token hiện có</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        /// <returns>Cặp token mới cùng thông tin user</returns>
        /// <exception cref="Project.SoQuy.Libs.Exceptions.AuthException">
        /// 1011, 1012, 1013, 1015 token không dùng được; 1003 tài khoản đã xoá; 1024 tài khoản bị khoá
        /// </exception>
        Task<AuthResponseDto> RefreshTokenAsync(RefreshTokenRequestDto dto, CancellationToken cancellationToken = default);

        /// <summary>
        /// Đăng xuất máy hiện tại: thu hồi cả phiên, access token của phiên đó bị từ chối ngay. Máy khác không đổi.
        /// Gọi lại hoặc token không tồn tại → không ném lỗi.
        /// </summary>
        /// <param name="dto">Thông tin refresh token cần thu hồi</param>
        /// <param name="cancellationToken">Token hủy bỏ</param>
        Task LogoutAsync(RefreshTokenRequestDto dto, CancellationToken cancellationToken = default);
    }
}
