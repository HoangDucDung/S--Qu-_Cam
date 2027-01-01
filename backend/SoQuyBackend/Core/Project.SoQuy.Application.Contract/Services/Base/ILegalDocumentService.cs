using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Contract.Services.Base
{
    /// <summary>
    /// Văn bản pháp lý công khai: Điều khoản dịch vụ, Chính sách quyền riêng tư — trang HTML tĩnh đóng gói trong
    /// bản build, phục vụ không cần đăng nhập để điền vào Google Play / App Store / màn hình đồng ý OAuth
    /// </summary>
    public interface ILegalDocumentService
    {
        /// <summary>
        /// Lấy trang HTML hoàn chỉnh của văn bản; nội dung đọc một lần rồi giữ trong bộ nhớ (không DB, không I/O ngoài)
        /// </summary>
        /// <param name="key"><c>terms</c> | <c>privacy</c>, không phân biệt hoa thường, bỏ khoảng trắng hai đầu</param>
        /// <param name="language"><c>vi</c> | <c>en</c>; null / rỗng / không hỗ trợ → <c>vi</c></param>
        /// <param name="cancellationToken">Huỷ yêu cầu</param>
        /// <returns>Trang HTML UTF-8 đầy đủ (<c>&lt;!doctype html&gt;</c>)</returns>
        /// <exception cref="BusinessException">3130 (HTTP 404) khi key không được hỗ trợ</exception>
        Task<string> GetHtmlAsync(string key, string? language, CancellationToken cancellationToken = default);
    }
}
