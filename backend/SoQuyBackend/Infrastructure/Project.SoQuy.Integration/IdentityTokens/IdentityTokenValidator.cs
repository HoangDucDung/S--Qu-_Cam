using System.Collections.Concurrent;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using Project.SoQuy.Extension;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Integration.IdentityTokens
{
    internal sealed class IdentityTokenValidator(ILazyloadProvider lazyloadProvider)
        : ServiceIntegrationBase<IdentityTokenValidator>(lazyloadProvider), IIdentityTokenValidator
    {
        /// <summary>Thời gian chờ tối đa cho cả việc xếp hàng và tải khoá</summary>
        private static readonly TimeSpan FetchTimeout = TimeSpan.FromSeconds(10);

        /// <summary>
        /// Vừa tải xong mà token mang <c>kid</c> lạ → không tải lại ngay, để token bịa không buộc máy chủ gọi ra ngoài liên tục
        /// </summary>
        private static readonly TimeSpan MinRefreshInterval = TimeSpan.FromMinutes(1);

        /// <summary>Khoá theo địa chỉ tải, dùng chung cho mọi request</summary>
        private static readonly ConcurrentDictionary<string, SigningKeyCache> Caches = new(StringComparer.Ordinal);

        public async Task<JwtSecurityToken?> ValidateAsync(string token, IdentityTokenRules rules, CancellationToken cancellationToken = default)
        {
            if (rules.Audiences.Count == 0)
            {
                Logger.LogError("Chưa cấu hình ClientIds cho {Provider}, mọi token bị từ chối", rules.Provider);
                return null;
            }

            var handler = new JwtSecurityTokenHandler { MapInboundClaims = false };
            if (!handler.CanReadToken(token))
            {
                Logger.LogWarning("Token {Provider} không đúng định dạng JWT", rules.Provider);
                return null;
            }

            JwtSecurityToken unvalidated;
            try
            {
                unvalidated = handler.ReadJwtToken(token);
            }
            catch (Exception ex) when (ex is SecurityTokenException or ArgumentException)
            {
                Logger.LogWarning("Không đọc được JWT {Provider} ({ErrorType})", rules.Provider, ex.GetType().Name);
                return null;
            }

            var keys = await GetSigningKeysAsync(unvalidated.Header.Kid, rules, cancellationToken);
            var parameters = new TokenValidationParameters
            {
                ValidIssuers = rules.Issuers,
                ValidAudiences = rules.Audiences,
                ValidateAudience = true,
                ValidateIssuer = true,
                ValidateLifetime = true,
                RequireSignedTokens = true,
                ValidAlgorithms = [SecurityAlgorithms.RsaSha256],
                IssuerSigningKeys = keys,
                // kid trong token phải là một khoá đã công bố, không thử lần lượt mọi khoá
                TryAllIssuerSigningKeys = false,
                ClockSkew = rules.ClockSkew,
            };

            JwtSecurityToken validated;
            try
            {
                handler.ValidateToken(token, parameters, out var result);
                validated = (JwtSecurityToken)result;
            }
            catch (SecurityTokenInvalidAudienceException ex)
            {
                Logger.LogWarning("Token {Provider} sai ứng dụng ({ErrorType}), Expo Go = {IsExpoGo}", rules.Provider,
                    ex.GetType().Name, unvalidated.Audiences.Contains("host.exp.Exponent", StringComparer.Ordinal));
                return null;
            }
            catch (Exception ex) when (ex is SecurityTokenException or ArgumentException)
            {
                Logger.LogWarning("Xác thực token {Provider} thất bại ({ErrorType})", rules.Provider, ex.GetType().Name);
                return null;
            }

            if (validated.Subject.IsNullOrEmpty())
            {
                Logger.LogWarning("Token {Provider} thiếu định danh sub", rules.Provider);
                return null;
            }
            return validated;
        }

        private async Task<IReadOnlyList<SecurityKey>> GetSigningKeysAsync(string? kid, IdentityTokenRules rules, CancellationToken cancellationToken)
        {
            var cache = Caches.GetOrAdd(rules.KeysUrl, _ => new SigningKeyCache());
            if (IsUsable(cache, kid, rules)) return cache.Keys;

            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
            timeout.CancelAfter(FetchTimeout);
            try
            {
                await cache.Lock.WaitAsync(timeout.Token);
                try
                {
                    // Yêu cầu khác có thể vừa tải xong trong lúc chờ
                    if (IsUsable(cache, kid, rules)) return cache.Keys;

                    var set = await BaseHttpClient.GetAsync<PublicKeySet>(rules.KeysUrl, cancellationToken: timeout.Token);
                    var keys = (set?.Keys ?? [])
                        .Where(k => k.Kty == "RSA" && k.N.HasValue() && k.E.HasValue())
                        .Select(k => (SecurityKey)new JsonWebKey { Kty = k.Kty, Kid = k.Kid, Alg = k.Alg, Use = k.Use, N = k.N, E = k.E })
                        .ToList();

                    if (keys.Count > 0)
                    {
                        cache.Keys = keys;
                        cache.FetchedAt = DateTimeOffset.UtcNow;
                        return keys;
                    }
                    Logger.LogError("{Provider} trả danh sách khoá công khai rỗng", rules.Provider);
                }
                finally
                {
                    cache.Lock.Release();
                }
            }
            catch (Exception ex) when (ex is HttpRequestException or JsonException
                || (ex is OperationCanceledException && !cancellationToken.IsCancellationRequested))
            {
                Logger.LogError("Không tải được khoá công khai {Provider} ({ErrorType})", rules.Provider, ex.GetType().Name);
            }

            // Nhà cung cấp lỗi: khoá cũ đúng kid vẫn kiểm được chữ ký
            if (cache.Has(kid)) return cache.Keys;
            throw new BusinessException(ErrorCode.ExternalProviderUnavailable, ErrorMessage.ExternalProviderUnavailable, HttpStatusCode.ServiceUnavailable);
        }

        private static bool IsUsable(SigningKeyCache cache, string? kid, IdentityTokenRules rules)
        {
            var age = DateTimeOffset.UtcNow - cache.FetchedAt;
            return age < rules.KeysLifetime && (cache.Has(kid) || age < MinRefreshInterval);
        }

        /// <summary>Chỉ dùng trong test — xoá khoá đã lưu giữa các ca</summary>
        internal static void ResetKeyCacheForTests() => Caches.Clear();

        /// <summary>Chỉ dùng trong test — coi khoá đã lưu là quá hạn, vẫn giữ khoá</summary>
        internal static void ExpireKeyCacheForTests()
        {
            foreach (var cache in Caches.Values) cache.FetchedAt = DateTimeOffset.MinValue;
        }
    }
}
