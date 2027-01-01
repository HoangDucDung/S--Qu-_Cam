using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Integration.OAuth
{
    /// <summary>
    /// Gọi địa chỉ token và địa chỉ thu hồi theo chuẩn OAuth 2.0, dùng chung cho Google và Apple. Chỉ ghi vào log mã HTTP và loại lỗi,
    /// không ghi nội dung gửi, nhận.
    /// </summary>
    public static class OAuthEndpoint
    {
        /// <summary>Thời gian chờ tối đa của một lần gọi</summary>
        private static readonly TimeSpan Timeout = TimeSpan.FromSeconds(10);

        /// <summary>
        /// Đổi mã ủy quyền. Nhà cung cấp từ chối mã → <c>null</c>.
        /// Lỗi mạng, quá giờ, nhà cung cấp lỗi, sai khóa bí mật hoặc phản hồi không đọc được → 503 / 1025.
        /// </summary>
        public static async Task<TResponse?> ExchangeAsync<TResponse>(
            HttpClient client, string url, Dictionary<string, string> form, string provider, ILogger logger, CancellationToken cancellationToken)
            where TResponse : class
        {
            return await SendAsync(client, url, form, provider, logger, async (response, token) =>
            {
                if (response.IsSuccessStatusCode)
                    return await response.Content.ReadFromJsonAsync<TResponse>(token) ?? throw Unavailable();

                var error = await ReadErrorAsync(response, token);
                // invalid_client: khóa bí mật của máy chủ sai, không phải lỗi của người dùng
                if (!IsRejected(response) || error == "invalid_client")
                {
                    logger.LogError("{Provider} không đổi được mã ({StatusCode}, {Error})", provider, (int)response.StatusCode, error);
                    throw Unavailable();
                }

                logger.LogWarning("{Provider} từ chối mã ủy quyền ({StatusCode}, {Error})", provider, (int)response.StatusCode, error);
                return null;
            }, cancellationToken);
        }

        /// <summary>
        /// Thu hồi token. Token đã mất hiệu lực (<c>invalid_token</c>) cũng là xong; mọi kết quả khác → 503 / 1025.
        /// </summary>
        public static async Task RevokeAsync(
            HttpClient client, string url, Dictionary<string, string> form, string provider, ILogger logger, CancellationToken cancellationToken)
        {
            await SendAsync<object>(client, url, form, provider, logger, async (response, token) =>
            {
                if (response.IsSuccessStatusCode) return null;

                var error = await ReadErrorAsync(response, token);
                if (IsRejected(response) && error == "invalid_token") return null;

                logger.LogWarning("{Provider} không thu hồi được quyền ({StatusCode}, {Error})", provider, (int)response.StatusCode, error);
                throw Unavailable();
            }, cancellationToken);
        }

        /// <summary>Lỗi 503 / 1025 chung khi không dùng được nhà cung cấp</summary>
        public static BusinessException Unavailable() =>
            new(ErrorCode.ExternalProviderUnavailable, ErrorMessage.ExternalProviderUnavailable, HttpStatusCode.ServiceUnavailable);

        private static async Task<TResult?> SendAsync<TResult>(
            HttpClient client, string url, Dictionary<string, string> form, string provider, ILogger logger,
            Func<HttpResponseMessage, CancellationToken, Task<TResult?>> read, CancellationToken cancellationToken) where TResult : class
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(Timeout);
            try
            {
                using var content = new FormUrlEncodedContent(form);
                using var response = await client.PostAsync(url, content, timeout.Token);
                return await read(response, timeout.Token);
            }
            catch (Exception ex) when (ex is HttpRequestException or JsonException
                || (ex is OperationCanceledException && !cancellationToken.IsCancellationRequested))
            {
                logger.LogError("Không gọi được {Provider} ({ErrorType})", provider, ex.GetType().Name);
                throw Unavailable();
            }
        }

        /// <summary>Nhà cung cấp hiểu yêu cầu và từ chối, khác với lỗi của chính họ</summary>
        private static bool IsRejected(HttpResponseMessage response) =>
            response.StatusCode is HttpStatusCode.BadRequest or HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden;

        /// <summary>Mã lỗi OAuth, <c>null</c> khi phản hồi không theo chuẩn</summary>
        private static async Task<string?> ReadErrorAsync(HttpResponseMessage response, CancellationToken cancellationToken)
        {
            try
            {
                return (await response.Content.ReadFromJsonAsync<OAuthErrorResponse>(cancellationToken))?.Error;
            }
            catch (JsonException)
            {
                return null;
            }
        }
    }
}
