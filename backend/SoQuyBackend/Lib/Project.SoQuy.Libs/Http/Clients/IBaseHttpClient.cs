namespace Project.SoQuy.Libs.Http.Clients
{
    /// <summary>
    /// Interface base để gọi HTTP ra bên ngoài.
    /// Hỗ trợ GET, POST, PUT, PATCH, DELETE với tùy chọn header, bearer token.
    /// </summary>
    public interface IBaseHttpClient
    {
        /// <summary>
        /// Thực hiện GET request và deserialize response về kiểu <typeparamref name="TResponse"/>.
        /// </summary>
        /// <typeparam name="TResponse">Kiểu dữ liệu cần deserialize từ response body.</typeparam>
        /// <param name="url">URL đầy đủ hoặc relative path.</param>
        /// <param name="headers">Header bổ sung cho request (tùy chọn).</param>
        /// <param name="cancellationToken">Token hủy request (tùy chọn).</param>
        Task<TResponse?> GetAsync<TResponse>(string url, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thực hiện POST request với body và deserialize response về kiểu <typeparamref name="TResponse"/>.
        /// </summary>
        /// <typeparam name="TRequest">Kiểu dữ liệu của request body.</typeparam>
        /// <typeparam name="TResponse">Kiểu dữ liệu cần deserialize từ response body.</typeparam>
        /// <param name="url">URL đầy đủ hoặc relative path.</param>
        /// <param name="body">Object sẽ được serialize thành JSON làm request body.</param>
        /// <param name="headers">Header bổ sung cho request (tùy chọn).</param>
        /// <param name="cancellationToken">Token hủy request (tùy chọn).</param>
        Task<TResponse?> PostAsync<TRequest, TResponse>(string url, TRequest body, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thực hiện POST request mà không cần deserialize response (fire-and-check).
        /// </summary>
        Task PostAsync<TRequest>(string url, TRequest body, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thực hiện PUT request với body và deserialize response về kiểu <typeparamref name="TResponse"/>.
        /// </summary>
        Task<TResponse?> PutAsync<TRequest, TResponse>(string url, TRequest body, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thực hiện PATCH request với body và deserialize response về kiểu <typeparamref name="TResponse"/>.
        /// </summary>
        Task<TResponse?> PatchAsync<TRequest, TResponse>(string url, TRequest body, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thực hiện DELETE request và deserialize response về kiểu <typeparamref name="TResponse"/>.
        /// </summary>
        Task<TResponse?> DeleteAsync<TResponse>(string url, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thực hiện DELETE request mà không cần deserialize response.
        /// </summary>
        Task DeleteAsync(string url, Dictionary<string, string>? headers = null, CancellationToken cancellationToken = default);

        /// <summary>
        /// Thiết lập Bearer token cho tất cả các request tiếp theo của instance này.
        /// </summary>
        /// <param name="token">JWT bearer token.</param>
        IBaseHttpClient WithBearerToken(string token);

        /// <summary>
        /// Thiết lập Base URL cho tất cả các request tiếp theo của instance này.
        /// </summary>
        /// <param name="baseUrl">URL gốc của service bên ngoài (ví dụ: "https://api.example.com").</param>
        IBaseHttpClient WithBaseUrl(string baseUrl);
    }
}
