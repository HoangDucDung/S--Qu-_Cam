using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using SoQuy.Controller.Base.Controllers;
using Project.SoQuy.Application.Contract.DTOs.Business;
using Project.SoQuy.Application.Contract.Services.Business;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;

namespace SoQuy.Controller.Business.Controllers
{
    public class UserController(ILazyloadProvider lazyloadProvider) : SoQuyBaseController<UserController>(lazyloadProvider)
    {
        // Ảnh đại diện 5 MB cộng phần đệm multipart
        private const long MaxAvatarUploadRequestBytes = 6 * 1024 * 1024;

        private IUserService UserService => _lazyloadProvider.LazyGetRequiredService<IUserService>();

        /// <summary>
        /// Lấy thông tin người dùng
        /// </summary>
        /// <param name="cancellationToken"></param>
        /// <returns></returns>
        [HttpGet]
        [ProducesResponseType(typeof(UserInfoDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetUserInfo(CancellationToken cancellationToken = default)
        {
            var user = await UserService.GetUserInfoAsync(UserContext.UserId, cancellationToken);
            return Ok(user);
        }

        /// <summary>
        /// Cập nhật thông tin chung: họ tên và số điện thoại (rỗng = xoá số)
        /// </summary>
        /// <param name="input">Họ tên + số điện thoại</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Thông tin người dùng sau khi lưu</returns>
        [HttpPut]
        [ProducesResponseType(typeof(UserInfoDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> UpdateUserInfo([FromBody] UpdateUserInfoDto input, CancellationToken cancellationToken = default)
        {
            var user = await UserService.UpdateUserInfoAsync(UserContext.UserId, input, cancellationToken);
            return Ok(user);
        }

        /// <summary>
        /// Đồng ý Điều khoản dịch vụ + Chính sách bảo vệ dữ liệu cá nhân phiên bản hiện hành. Lưu phiên bản và thời
        /// điểm theo giờ máy chủ; gọi lại khi đã đồng ý chỉ cập nhật thời điểm. App gọi từ màn "Điều khoản đã cập nhật" khi
        /// <c>legalAcceptedVersion</c> khác <c>legalVersion</c> trong hồ sơ.
        /// </summary>
        /// <param name="input">Phiên bản người dùng đang xem (= <c>legalVersion</c> của hồ sơ)</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Thông tin người dùng sau khi lưu</returns>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 107–108 | Validation | Thiếu / quá dài `version` (HTTP 400) |
        /// | 1003 | AccountNotFound | Tài khoản không còn (đã bị xoá) |
        /// | 3131 | LegalVersionOutdated | Phiên bản khác phiên bản hiện hành — tải lại hồ sơ và hỏi lại (HTTP 409) |
        /// </remarks>
        [HttpPut("legal-acceptance")]
        [ProducesResponseType(typeof(UserInfoDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> AcceptLegal([FromBody] LegalAcceptanceDto input, CancellationToken cancellationToken = default)
        {
            var user = await UserService.AcceptLegalAsync(UserContext.UserId, input, cancellationToken);
            return Ok(user);
        }

        /// <summary>
        /// Đổi ảnh đại diện của người đang đăng nhập. Ảnh lưu vào thư mục <c>avatars/&lt;userId&gt;/</c> của
        /// chính người đó (userId lấy từ token, không từ form), ảnh tự tải trước đó bị xoá; đăng nhập Google sau này
        /// không ghi đè ảnh này. Có lỗi → ảnh đang dùng giữ nguyên.
        /// </summary>
        /// <param name="form">Multipart, field <c>avatar</c>: JPEG / PNG / WebP theo nội dung thật, tối đa 5 MB</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Thông tin người dùng sau khi đổi — <c>avatarUrl</c> dạng tương đối <c>/media/avatars/…</c></returns>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 1003 | AccountNotFound | Tài khoản không còn (đã bị xoá) |
        /// | 3006 | ImageInvalidFormat | Tệp không phải JPEG / PNG / WebP |
        /// | 3007 | ImageTooLarge | Tệp vượt quá 5 MB |
        /// | 3011 | ImageEmpty | Không gửi tệp |
        /// </remarks>
        [HttpPut("avatar")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(MaxAvatarUploadRequestBytes)]
        [RequestFormLimits(MultipartBodyLengthLimit = MaxAvatarUploadRequestBytes)]
        [ProducesResponseType(typeof(UserInfoDto), StatusCodes.Status200OK)]
        public async Task<IActionResult> UpdateAvatar([FromForm] UpdateAvatarDto form, CancellationToken cancellationToken = default)
        {
            var avatar = form.Avatar;
            var upload = avatar is null
                ? new AvatarUploadDto()
                : new AvatarUploadDto { FileName = avatar.FileName, SizeBytes = avatar.Length, Content = avatar.OpenReadStream() };

            try
            {
                var user = await UserService.UpdateAvatarAsync(UserContext.UserId, upload, cancellationToken);
                return Ok(user);
            }
            finally
            {
                await upload.Content.DisposeAsync();
            }
        }

        /// <summary>Cho biết tài khoản đang đăng nhập có liên kết với Apple hay không.</summary>
        [HttpGet("apple-status")]
        public async Task<IActionResult> GetAppleStatus() =>
            Ok(new { linked = await UserService.IsAppleLinkedAsync(UserContext.UserId) });

        /// <summary>
        /// Xoá HẲN tài khoản đang đăng nhập và toàn bộ lịch sử: ảnh đại diện, dữ liệu nghiệp vụ, phiên đăng nhập. Không khôi phục được —
        /// app hỏi xác nhận trước, xong thì xoá phiên trên máy. Quỹ chỉ có mình bị xóa theo; ở quỹ của người khác thì tên được giữ lại.
        /// </summary>
        /// <param name="cancellationToken"></param>
        /// <param name="appleAuthorizationCode">Mã ủy quyền để thu hồi quyền đăng nhập Apple nếu có liên kết.</param>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 108 | ValidationTooLong | Mã ủy quyền Apple vượt độ dài cho phép (HTTP 400) |
        /// | 1003 | AccountNotFound | Tài khoản không còn (đã bị xoá) |
        /// | 3138 | FundOwnershipTransferRequired | Còn là chủ quỹ có người khác đang có tài khoản; không xóa gì (HTTP 409) |
        /// </remarks>
        [HttpDelete]
        [ProducesResponseType(StatusCodes.Status409Conflict)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status200OK)]
        public async Task<IActionResult> DeleteAccount(CancellationToken cancellationToken = default,
            [FromHeader(Name = "X-Apple-Authorization-Code"), Display(Name = "Mã ủy quyền Apple"),
             MaxLength(UserFieldConstants.AppleAuthorizationCodeMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)]
            string? appleAuthorizationCode = null)
        {
            var appleRevocationRequired = await UserService.DeleteAccountAsync(UserContext.UserId, cancellationToken, appleAuthorizationCode);
            return Ok(new { appleRevocationRequired });
        }
    }
}
