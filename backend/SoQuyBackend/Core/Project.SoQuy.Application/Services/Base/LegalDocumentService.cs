using System.Collections.Concurrent;
using System.Net;
using System.Reflection;
using Project.SoQuy.Application.Contract.Services.Base;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Services.Base
{
    /// <summary>
    /// Văn bản pháp lý công khai — đọc tệp HTML nhúng <c>Legal/Documents/&lt;key&gt;.&lt;lang&gt;.html</c>
    /// </summary>
    internal sealed class LegalDocumentService(ILazyloadProvider lazyloadProvider) : SoQuyServiceBase<LegalDocumentService>(lazyloadProvider), ILegalDocumentService
    {
        /// <summary>Nội dung bất biến trong một bản build → đọc một lần cho cả tiến trình</summary>
        private static readonly ConcurrentDictionary<string, string> Cache = new();

        public Task<string> GetHtmlAsync(string key, string? language, CancellationToken cancellationToken = default)
        {
            var normalizedKey = key?.Trim().ToLowerInvariant() ?? string.Empty;
            if (!LegalConstants.Keys.Contains(normalizedKey))
                throw new BusinessException(ErrorCode.LegalDocumentNotFound, ErrorMessage.LegalDocumentNotFound, HttpStatusCode.NotFound);

            var normalizedLanguage = language?.Trim().ToLowerInvariant();
            if (normalizedLanguage is null || !LegalConstants.Languages.Contains(normalizedLanguage))
                normalizedLanguage = LegalConstants.DefaultLanguage;

            var html = Cache.GetOrAdd($"{normalizedKey}.{normalizedLanguage}", LoadResource);
            return Task.FromResult(html);
        }

        private static string LoadResource(string fileStem)
        {
            var assembly = typeof(LegalDocumentService).Assembly;
            var resourceName = $"{assembly.GetName().Name}.{LegalConstants.ResourceFolder}.{fileStem}.html";
            using var stream = assembly.GetManifestResourceStream(resourceName)
                // Thiếu tệp là lỗi đóng gói bản build (EmbeddedResource trong .csproj), không phải lỗi người dùng
                ?? throw new InvalidOperationException($"Thiếu tài nguyên nhúng {resourceName}");
            using var reader = new StreamReader(stream, System.Text.Encoding.UTF8);
            return reader.ReadToEnd();
        }
    }
}
