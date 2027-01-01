using Project.SoQuy.Extension;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;

namespace Project.SoQuy.Libs.Http.Clients
{
    /// <summary>
    /// Implementation base để gọi HTTP ra bên ngoài.
    /// Wrap <see cref="HttpClient"/> với các helper method chuẩn hóa serialize/deserialize JSON.
    /// </summary>
    public class BaseHttpClient(HttpClient httpClient) : IBaseHttpClient
    {
        private readonly HttpClient _httpClient = httpClient;

        private static readonly JsonSerializerOptions _jsonOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            PropertyNameCaseInsensitive = true,
            DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
        };

        #region Fluent Configuration

        /// <inheritdoc/>
        public IBaseHttpClient WithBearerToken(string token)
        {
            _httpClient.DefaultRequestHeaders.Authorization =
                new AuthenticationHeaderValue("Bearer", token);
            return this;
        }

        /// <inheritdoc/>
        public IBaseHttpClient WithBaseUrl(string baseUrl)
        {
            _httpClient.BaseAddress = new Uri(baseUrl.TrimEnd('/') + "/");
            return this;
        }

        #endregion

        #region GET

        /// <inheritdoc/>
        public async Task<TResponse?> GetAsync<TResponse>(string url, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default)
        {
            using var request = BuildRequest(HttpMethod.Get, url, headers: headers);
            return await SendAsync<TResponse>(request, cancellationToken);
        }

        #endregion

        #region POST

        /// <inheritdoc/>
        public async Task<TResponse?> PostAsync<TRequest, TResponse>(string url, TRequest body, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default)
        {
            using var request = BuildRequest(HttpMethod.Post, url, body, headers);
            return await SendAsync<TResponse>(request, cancellationToken);
        }

        /// <inheritdoc/>
        public async Task PostAsync<TRequest>(string url, TRequest body, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default)
        {
            using var request = BuildRequest(HttpMethod.Post, url, body, headers);
            await SendAsync(request, cancellationToken);
        }

        #endregion

        #region PUT

        /// <inheritdoc/>
        public async Task<TResponse?> PutAsync<TRequest, TResponse>(string url, TRequest body, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default)
        {
            using var request = BuildRequest(HttpMethod.Put, url, body, headers);
            return await SendAsync<TResponse>(request, cancellationToken);
        }

        #endregion

        #region PATCH

        /// <inheritdoc/>
        public async Task<TResponse?> PatchAsync<TRequest, TResponse>(string url, TRequest body, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default)
        {
            using var request = BuildRequest(HttpMethod.Patch, url, body, headers);
            return await SendAsync<TResponse>(request, cancellationToken);
        }

        #endregion

        #region DELETE

        /// <inheritdoc/>
        public async Task<TResponse?> DeleteAsync<TResponse>(string url, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default)
        {
            using var request = BuildRequest(HttpMethod.Delete, url, headers: headers);
            return await SendAsync<TResponse>(request, cancellationToken);
        }

        /// <inheritdoc/>
        public async Task DeleteAsync(string url, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default)
        {
            using var request = BuildRequest(HttpMethod.Delete, url, headers: headers);
            await SendAsync(request, cancellationToken);
        }

        #endregion

        #region Private Helpers

        /// <summary>
        /// Tạo <see cref="HttpRequestMessage"/> với body JSON và header tùy chỉnh.
        /// </summary>
        private static HttpRequestMessage BuildRequest<TBody>(HttpMethod method, string url, TBody? body = default, Dictionary<string, string>? headers = null)
        {
            var request = new HttpRequestMessage(method, url);

            if (body is not null)
            {
                var json = JsonSerializer.Serialize(body, _jsonOptions);
                request.Content = new StringContent(json, Encoding.UTF8, "application/json");
            }

            if (headers is not null)
            {
                foreach (var (key, value) in headers)
                {
                    request.Headers.TryAddWithoutValidation(key, value);
                }
            }

            return request;
        }

        /// <summary>
        /// Overload BuildRequest không có body (dùng cho GET, DELETE).
        /// </summary>
        private static HttpRequestMessage BuildRequest(HttpMethod method, string url, Dictionary<string, string>? headers = null) => BuildRequest<object>(method, url, null, headers);

        /// <summary>
        /// Gửi request và deserialize response body về <typeparamref name="TResponse"/>.
        /// </summary>
        private async Task<TResponse?> SendAsync<TResponse>(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var response = await _httpClient.SendAsync(request, cancellationToken);
            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync(cancellationToken);

            if (json.IsNullOrEmpty()) return default;

            return JsonSerializer.Deserialize<TResponse>(json, _jsonOptions);
        }

        /// <summary>
        /// Gửi request và chỉ kiểm tra status code, không deserialize body.
        /// </summary>
        private async Task SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var response = await _httpClient.SendAsync(request, cancellationToken);
            response.EnsureSuccessStatusCode();
        }

        #endregion
    }
}
