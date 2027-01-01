using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SoQuy.Controller.Base.Controllers;
using Project.SoQuy.Application.Contract.Services.Base;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Http.Responses;

namespace SoQuy.Controller.Business.Controllers
{
    /// <summary>
    /// Văn bản pháp lý công khai: Điều khoản dịch vụ, Chính sách quyền riêng tư — trang HTML mở thẳng trên trình
    /// duyệt, dùng làm đường dẫn điền vào Google Play, App Store, màn hình đồng ý OAuth
    /// </summary>
    public class LegalController(ILazyloadProvider lazyloadProvider) : SoQuyBaseController<LegalController>(lazyloadProvider)
    {
        private const string HtmlContentType = "text/html; charset=utf-8";

        private ILegalDocumentService LegalDocumentService => _lazyloadProvider.LazyGetRequiredService<ILegalDocumentService>();

        /// <summary>
        /// Trang HTML của văn bản pháp lý — không cần đăng nhập (token sai / hết hạn đi kèm bị bỏ qua), trình duyệt được lưu
        /// đệm 1 giờ. Trả <c>text/html</c> chứ không phải DTO để mở trực tiếp được.
        /// </summary>
        /// <param name="key"><c>terms</c> (Điều khoản dịch vụ) | <c>privacy</c> (Chính sách quyền riêng tư), không phân biệt hoa thường</param>
        /// <param name="lang"><c>vi</c> (mặc định) | <c>en</c>; giá trị khác → <c>vi</c></param>
        /// <param name="cancellationToken">Huỷ yêu cầu</param>
        /// <remarks>
        /// **Error codes:**
        /// | Code | Tên | Mô tả |
        /// |------|-----|-------|
        /// | 3130 | LegalDocumentNotFound | Key không được hỗ trợ (HTTP 404) |
        /// | 108 | ValidationTooLong | `key` / `lang` quá dài (HTTP 400) |
        /// </remarks>
        [HttpGet("{key}")]
        [AllowAnonymous]
        // Không dùng [Produces("text/html")]: nó ép cả phản hồi lỗi JSON (400 / 404) sang HTML → 406
        [ProducesResponseType(typeof(string), StatusCodes.Status200OK, "text/html")]
        [ProducesResponseType(typeof(ApiResponse), StatusCodes.Status400BadRequest)]
        [ProducesResponseType(typeof(ApiResponse), StatusCodes.Status404NotFound)]
        public async Task<IActionResult> GetAsync(
            [FromRoute, Display(Name = "Mã văn bản"), MaxLength(LegalConstants.KeyMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)] string key,
            [FromQuery, Display(Name = "Ngôn ngữ"), MaxLength(LegalConstants.LanguageMaxLength, ErrorMessage = ErrorMessage.ValidationTooLong)] string? lang = null,
            CancellationToken cancellationToken = default)
        {
            var html = await LegalDocumentService.GetHtmlAsync(key, lang, cancellationToken);
            Response.Headers.CacheControl = "public, max-age=3600";
            return Content(html, HtmlContentType);
        }
    }
}
