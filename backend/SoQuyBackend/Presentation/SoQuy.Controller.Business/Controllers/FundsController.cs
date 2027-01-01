using Microsoft.AspNetCore.Mvc;
using SoQuy.Controller.Base.Controllers;
using Project.SoQuy.Application.Contract.DTOs.Funds;
using Project.SoQuy.Application.Contract.Services.Funds;
using Project.SoQuy.Libs.DependencyInjection;

namespace SoQuy.Controller.Business.Controllers
{
    /// <summary>
    /// Quỹ của người đang đăng nhập
    /// </summary>
    public class FundsController(ILazyloadProvider lazyloadProvider) : SoQuyBaseController<FundsController>(lazyloadProvider)
    {
        // Ảnh quỹ 10 MB cộng phần đệm multipart
        private const long MaxImageUploadRequestBytes = 11 * 1024 * 1024;

        private IFundService FundService => _lazyloadProvider.LazyGetRequiredService<IFundService>();

        /// <summary>
        /// Tạo quỹ. Người gọi thành chủ quỹ, đồng thời là người giữ tiền; số dư ban đầu 0 đồng. Gửi lại cùng <c>requestId</c> chỉ ra một
        /// quỹ: lần sau trả 200 kèm quỹ như đã lưu, không ghi đè. Ảnh gửi sau bằng <c>PUT /Funds/{fundId}/image</c>.
        /// </summary>
        /// <param name="input">Thông tin quỹ</param>
        /// <param name="cancellationToken"></param>
        /// <returns>201 khi vừa tạo, 200 khi lần gửi trước đã tạo xong</returns>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 106–110 | Validation | Thiếu, quá dài hoặc sai dạng trường (HTTP 400) |
        /// | 1003 | AccountNotFound | Tài khoản không còn (đã bị xoá) |
        /// | 3137 | FundCreateConflict | `requestId` đã dùng cho quỹ không còn hoặc không phải của người gọi — sinh mã mới (HTTP 409) |
        /// </remarks>
        [HttpPost]
        [ProducesResponseType(typeof(FundDetailDto), StatusCodes.Status201Created)]
        [ProducesResponseType(typeof(FundDetailDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status409Conflict)]
        public async Task<IActionResult> CreateFund([FromBody] CreateFundDto input, CancellationToken cancellationToken = default)
        {
            var result = await FundService.CreateAsync(UserContext.UserId, input, cancellationToken);
            return result.Created
                ? CreatedAtAction(nameof(GetFund), new { fundId = result.Fund.Id }, result.Fund)
                : Ok(result.Fund);
        }

        /// <summary>
        /// Các quỹ tôi đang tham gia, mới tham gia trước. Chưa có quỹ nào → mảng rỗng
        /// </summary>
        /// <param name="cancellationToken"></param>
        [HttpGet]
        [ProducesResponseType(typeof(IReadOnlyList<FundSummaryDto>), StatusCodes.Status200OK)]
        public async Task<IActionResult> GetMyFunds(CancellationToken cancellationToken = default)
        {
            return Ok(await FundService.GetMineAsync(UserContext.UserId, cancellationToken));
        }

        /// <summary>
        /// Chi tiết một quỹ. Mọi thành viên xem được
        /// </summary>
        /// <param name="fundId">Mã quỹ</param>
        /// <param name="cancellationToken"></param>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 106 | InvalidRequest | Mã quỹ sai dạng (HTTP 400) |
        /// | 3132 | FundNotFound | Sai mã, đã xóa hoặc không phải thành viên (HTTP 404) |
        /// </remarks>
        [HttpGet("{fundId}")]
        [ProducesResponseType(typeof(FundDetailDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetFund(Guid fundId, CancellationToken cancellationToken = default)
        {
            return Ok(await FundService.GetDetailAsync(UserContext.UserId, fundId, cancellationToken));
        }

        /// <summary>
        /// Chủ quỹ sửa tên, loại, mô tả và quy tắc duyệt. Gửi đủ các trường; không đổi gì vẫn trả 200. Loại đã khóa thì gửi lại đúng
        /// <c>type</c> và <c>customTypeName</c> đang có để lưu các trường khác.
        /// </summary>
        /// <param name="fundId">Mã quỹ</param>
        /// <param name="input">Toàn bộ thông tin mới</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Chi tiết quỹ sau khi lưu</returns>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 106–110 | Validation | Thiếu, quá dài hoặc sai dạng trường (HTTP 400) |
        /// | 3132 | FundNotFound | Sai mã, đã xóa hoặc không phải thành viên (HTTP 404) |
        /// | 3133 | FundOwnerRequired | Thành viên nhưng không phải chủ quỹ (HTTP 403) |
        /// | 3134 | FundTypeLocked | Đổi loại hoặc tên loại khi đã từng có giao dịch; không lưu gì (HTTP 409) |
        /// </remarks>
        [HttpPut("{fundId}")]
        [ProducesResponseType(typeof(FundDetailDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status409Conflict)]
        public async Task<IActionResult> UpdateFund(Guid fundId, [FromBody] UpdateFundDto input, CancellationToken cancellationToken = default)
        {
            return Ok(await FundService.UpdateAsync(UserContext.UserId, fundId, input, cancellationToken));
        }

        /// <summary>
        /// Chủ quỹ đặt hoặc thay ảnh quỹ. Ảnh cũ bị xóa sau khi lưu xong; có lỗi → ảnh đang dùng giữ nguyên
        /// </summary>
        /// <param name="fundId">Mã quỹ</param>
        /// <param name="form">Multipart, field <c>image</c>: JPEG / PNG / WebP theo nội dung thật, tối đa 10 MB</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Chi tiết quỹ sau khi lưu — <c>imageUrl</c> dạng tương đối <c>/media/funds/…</c></returns>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 106 | InvalidRequest | Mã quỹ sai dạng, hoặc cả request vượt 11 MB (HTTP 400) |
        /// | 3132 | FundNotFound | Sai mã, đã xóa hoặc không phải thành viên (HTTP 404) |
        /// | 3133 | FundOwnerRequired | Thành viên nhưng không phải chủ quỹ (HTTP 403) |
        /// | 3006 | ImageInvalidFormat | Tệp không phải JPEG / PNG / WebP (HTTP 422) |
        /// | 3007 | ImageTooLarge | Tệp vượt quá 10 MB (HTTP 422) |
        /// | 3011 | ImageEmpty | Không gửi tệp (HTTP 422) |
        /// </remarks>
        [HttpPut("{fundId}/image")]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(MaxImageUploadRequestBytes)]
        [RequestFormLimits(MultipartBodyLengthLimit = MaxImageUploadRequestBytes)]
        [ProducesResponseType(typeof(FundDetailDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
        public async Task<IActionResult> SetFundImage(Guid fundId, [FromForm] UpdateFundImageDto form, CancellationToken cancellationToken = default)
        {
            var image = form.Image;
            var upload = image is null
                ? new FundImageUploadDto()
                : new FundImageUploadDto { FileName = image.FileName, SizeBytes = image.Length, Content = image.OpenReadStream() };

            try
            {
                return Ok(await FundService.SetImageAsync(UserContext.UserId, fundId, upload, cancellationToken));
            }
            finally
            {
                await upload.Content.DisposeAsync();
            }
        }

        /// <summary>
        /// Chủ quỹ gỡ ảnh quỹ, app dùng lại biểu tượng của loại. Quỹ vốn không có ảnh vẫn trả 200
        /// </summary>
        /// <param name="fundId">Mã quỹ</param>
        /// <param name="cancellationToken"></param>
        /// <returns>Chi tiết quỹ với <c>imageUrl</c> là null</returns>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 106 | InvalidRequest | Mã quỹ sai dạng (HTTP 400) |
        /// | 3132 | FundNotFound | Sai mã, đã xóa hoặc không phải thành viên (HTTP 404) |
        /// | 3133 | FundOwnerRequired | Thành viên nhưng không phải chủ quỹ (HTTP 403) |
        /// </remarks>
        [HttpDelete("{fundId}/image")]
        [ProducesResponseType(typeof(FundDetailDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> RemoveFundImage(Guid fundId, CancellationToken cancellationToken = default)
        {
            return Ok(await FundService.RemoveImageAsync(UserContext.UserId, fundId, cancellationToken));
        }

        /// <summary>
        /// Chủ quỹ xóa quỹ tạo nhầm: chưa từng có giao dịch và không còn người khác đang có tài khoản. App hỏi xác nhận trước. Gọi lần hai
        /// trả 404, app coi như đã xóa.
        /// </summary>
        /// <param name="fundId">Mã quỹ</param>
        /// <param name="cancellationToken"></param>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 106 | InvalidRequest | Mã quỹ sai dạng (HTTP 400) |
        /// | 3132 | FundNotFound | Sai mã, đã xóa hoặc không phải thành viên (HTTP 404) |
        /// | 3133 | FundOwnerRequired | Thành viên nhưng không phải chủ quỹ (HTTP 403) |
        /// | 3135 | FundHasTransactions | Quỹ đã từng có giao dịch (HTTP 409) |
        /// | 3136 | FundHasOtherMembers | Còn người khác đang có tài khoản trong quỹ (HTTP 409) |
        /// </remarks>
        [HttpDelete("{fundId}")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        [ProducesResponseType(StatusCodes.Status409Conflict)]
        public async Task<IActionResult> DeleteFund(Guid fundId, CancellationToken cancellationToken = default)
        {
            await FundService.DeleteAsync(UserContext.UserId, fundId, cancellationToken);
            return NoContent();
        }
    }
}
