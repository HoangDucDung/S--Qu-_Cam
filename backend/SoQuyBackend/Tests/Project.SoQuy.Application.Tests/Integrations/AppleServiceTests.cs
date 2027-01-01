using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Moq;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Integration.Apple.Services;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Integrations
{
    /// <summary>
    /// Kiểm tra xác thực danh tính và thu hồi quyền Apple theo cấu hình.
    /// </summary>
    [Collection(IdentityTokenCollection.Name)]
    public class AppleServiceTests
    {
        private const string Issuer = "https://identity.example.test";
        private const string KeysUrl = Issuer + "/test/keys";
        private const string TokenUrl = Issuer + "/test/token";
        private const string RevokeUrl = Issuer + "/test/revoke";
        private static readonly TimeSpan SecretLifetime = TimeSpan.FromMinutes(7);
        private const string BundleId = "vn.com.soquy";
        private const string ServicesId = "vn.com.soquy.web";
        private const string RawNonce = "raw-nonce-123";

        private readonly IdentityTokenIssuer _issuer = new(KeysUrl);
        private readonly AppleService _service;
        private readonly Mock<IHttpClientFactory> _clients = new();
        private readonly Mock<IAppleConfig> _config = new();

        public AppleServiceTests()
        {
            var config = _config;
            config.SetupGet(x => x.Url).Returns(Issuer + "/");
            config.SetupGet(x => x.KeysUrl).Returns(KeysUrl);
            config.SetupGet(x => x.TokenUrl).Returns(TokenUrl);
            config.SetupGet(x => x.RevokeUrl).Returns(RevokeUrl);
            config.SetupGet(x => x.KeysLifetime).Returns(TimeSpan.FromHours(1));
            config.SetupGet(x => x.ClientSecretLifetime).Returns(SecretLifetime);
            config.SetupGet(x => x.ClockSkew).Returns(TimeSpan.FromSeconds(15));
            config.SetupGet(x => x.ClientIds).Returns([BundleId]);

            var provider = _issuer.Provider;
            provider.Setup(x => x.LazyGetRequiredService<IAppleConfig>()).Returns(config.Object);
            provider.Setup(x => x.LazyGetRequiredService<IHttpClientFactory>()).Returns(_clients.Object);
            _service = new AppleService(provider.Object);
        }

        private sealed class AppleHandler(string token, bool failRevocation, string? rawResponse = null) : HttpMessageHandler
        {
            public List<(string Url, string Body)> Calls { get; } = [];

            protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
            {
                var url = request.RequestUri!.AbsoluteUri;
                Calls.Add((url, await request.Content!.ReadAsStringAsync(cancellationToken)));
                if (url == TokenUrl)
                {
                    if (rawResponse is not null)
                        return new HttpResponseMessage { Content = new StringContent(rawResponse, Encoding.UTF8, "application/json") };
                    return new HttpResponseMessage { Content = System.Net.Http.Json.JsonContent.Create(
                        new { id_token = token, refresh_token = "apple-refresh", access_token = "apple-access" }) };
                }
                return new HttpResponseMessage(failRevocation ? System.Net.HttpStatusCode.BadRequest : System.Net.HttpStatusCode.OK);
            }
        }

        [Theory]
        [InlineData("{")]
        [InlineData("null")]
        [InlineData("{}")]
        [InlineData("{\"id_token\":null,\"refresh_token\":\"x\"}")]
        [InlineData("{\"id_token\":\"x\",\"refresh_token\":null}")]
        [InlineData("{\"id_token\":\"x\",\"refresh_token\":\" \"}")]
        [InlineData("{\"id_token\":123,\"refresh_token\":\"x\"}")]
        [InlineData("{\"id_token\":\"x\",\"refresh_token\":123}")]
        public async Task RevokeAsync_PhanHoiJsonKhongHopLe_KhongThuHoi(string json)
        {
            using var key = ECDsa.Create(ECCurve.NamedCurves.nistP256);
            _config.SetupGet(x => x.TeamId).Returns("TEAM");
            _config.SetupGet(x => x.KeyId).Returns("KEY");
            _config.SetupGet(x => x.PrivateKey).Returns(key.ExportPkcs8PrivateKeyPem());
            var handler = new AppleHandler("", false, json);
            using var client = new HttpClient(handler);
            _clients.Setup(x => x.CreateClient("AppleRevocation")).Returns(client);

            Assert.False(await _service.RevokeAsync("fresh-code", "apple-sub-1", CancellationToken.None));
            Assert.Single(handler.Calls);
            Assert.Equal(TokenUrl, handler.Calls[0].Url);
        }

        [Theory]
        [InlineData("apple-sub-1", false, true)]
        [InlineData("other-sub", false, false)]
        [InlineData("apple-sub-1", true, false)]
        public async Task RevokeAsync_ChiThuHoiKhiSubKhop(string subject, bool failRevocation, bool expected)
        {
            using var key = ECDsa.Create(ECCurve.NamedCurves.nistP256);
            _config.SetupGet(x => x.TeamId).Returns("TEAM");
            _config.SetupGet(x => x.KeyId).Returns("KEY");
            _config.SetupGet(x => x.PrivateKey).Returns(key.ExportPkcs8PrivateKeyPem());
            var handler = new AppleHandler(CreateToken(includeEmail: false), failRevocation);
            using var client = new HttpClient(handler);
            _clients.Setup(x => x.CreateClient("AppleRevocation")).Returns(client);

            Assert.Equal(expected, await _service.RevokeAsync("fresh-code", subject, CancellationToken.None));
            Assert.Equal(TokenUrl, handler.Calls[0].Url);
            Assert.Contains("code=fresh-code", handler.Calls[0].Body);
            var form = System.Web.HttpUtility.ParseQueryString(handler.Calls[0].Body);
            var secret = new JwtSecurityTokenHandler().ReadJwtToken(form["client_secret"]);
            Assert.Equal(Issuer, Assert.Single(secret.Audiences));
            Assert.Equal(SecretLifetime, secret.ValidTo - secret.IssuedAt);
            if (subject == "other-sub")
                Assert.Single(handler.Calls);
            else
            {
                Assert.Equal(2, handler.Calls.Count);
                Assert.Equal(RevokeUrl, handler.Calls[1].Url);
                Assert.Contains("token=apple-refresh", handler.Calls[1].Body);
            }
        }

        [Theory]
        [InlineData("  ", "apple-sub-1")]
        [InlineData("fresh-code", "\t")]
        public async Task RevokeAsync_MaHoacSubChiCoKhoangTrang_KhongGoiApple(string code, string subject)
        {
            using var key = ECDsa.Create(ECCurve.NamedCurves.nistP256);
            _config.SetupGet(x => x.TeamId).Returns("TEAM");
            _config.SetupGet(x => x.KeyId).Returns("KEY");
            _config.SetupGet(x => x.PrivateKey).Returns(key.ExportPkcs8PrivateKeyPem());

            Assert.False(await _service.RevokeAsync(code, subject, CancellationToken.None));
            _clients.Verify(x => x.CreateClient(It.IsAny<string>()), Times.Never);
        }

        // ---------- Đổi mã ủy quyền, ngắt quyền ----------

        private readonly FakeHttpHandler _http = new();

        private void UseSigningKey()
        {
            using var key = ECDsa.Create(ECCurve.NamedCurves.nistP256);
            _config.SetupGet(x => x.TeamId).Returns("TEAM");
            _config.SetupGet(x => x.KeyId).Returns("KEY");
            _config.SetupGet(x => x.PrivateKey).Returns(key.ExportPkcs8PrivateKeyPem());
            _config.SetupGet(x => x.ClientIds).Returns([BundleId, ServicesId]);
            _clients.Setup(x => x.CreateClient("AppleRevocation")).Returns(() => new HttpClient(_http, disposeHandler: false));
        }

        private static async Task AssertUnavailableAsync(Func<Task> action)
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(action);
            Assert.Equal(ErrorCode.ExternalProviderUnavailable, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.ServiceUnavailable, ex.StatusCode);
        }

        [Theory]
        [InlineData(BundleId, null)]                               // iOS
        [InlineData(ServicesId, "https://soquy.test/callback")]    // Android, web
        public async Task DoiMa_Dung_DungClientIdVaRedirectUriDuocTruyen(string clientId, string? redirectUri)
        {
            UseSigningKey();
            _http.Reply(HttpStatusCode.OK, new { id_token = CreateToken(audience: clientId, nonce: Sha256Hex(RawNonce)), refresh_token = "refresh" });

            var grant = await _service.ExchangeCodeAsync("ma-dung", clientId, redirectUri, RawNonce);

            Assert.Equal(("apple-sub-1", clientId, "refresh"), (grant!.Subject, grant.ClientId, grant.RefreshToken));
            var (url, form) = Assert.Single(_http.Calls);
            Assert.Equal(TokenUrl, url);
            Assert.Equal(clientId, form["client_id"]);
            Assert.Equal("ma-dung", form["code"]);
            Assert.Equal(redirectUri, form["redirect_uri"]);
            var secret = new JwtSecurityTokenHandler().ReadJwtToken(form["client_secret"]);
            Assert.Equal(clientId, secret.Subject);
            Assert.Equal("TEAM", secret.Issuer);
            Assert.Equal(Issuer, Assert.Single(secret.Audiences));
            Assert.Equal(SecretLifetime, secret.ValidTo - secret.IssuedAt);
        }

        [Fact]
        public async Task DoiMa_SaiNonce_SaiAud_ThieuIdToken_TraNull()
        {
            UseSigningKey();
            _http.Reply(HttpStatusCode.OK, new { id_token = CreateToken(nonce: Sha256Hex("khac")), refresh_token = "refresh" })
                // aud thuộc ClientIds nhưng khác client_id vừa dùng
                .Reply(HttpStatusCode.OK, new { id_token = CreateToken(audience: ServicesId, nonce: Sha256Hex(RawNonce)), refresh_token = "refresh" })
                .Reply(HttpStatusCode.OK, new { refresh_token = "refresh" });

            for (var i = 0; i < 3; i++)
                Assert.Null(await _service.ExchangeCodeAsync("ma", BundleId, null, RawNonce));
        }

        [Fact]
        public async Task DoiMa_AppleTuChoiMa_TraNull()
        {
            UseSigningKey();
            _http.Reply(HttpStatusCode.BadRequest, new { error = "invalid_grant" });

            Assert.Null(await _service.ExchangeCodeAsync("ma-sai", BundleId, null, RawNonce));
        }

        [Fact]
        public async Task DoiMa_ThieuHoacSaiKhoaRieng_503_KhongGoiApple()
        {
            UseSigningKey();
            _config.SetupGet(x => x.PrivateKey).Returns("khong phai PEM");
            await AssertUnavailableAsync(() => _service.ExchangeCodeAsync("ma", BundleId, null, null));
            _config.SetupGet(x => x.PrivateKey).Returns("");
            await AssertUnavailableAsync(() => _service.ExchangeCodeAsync("ma", BundleId, null, null));
            await AssertUnavailableAsync(() => _service.RevokeTokenAsync("refresh", BundleId));

            Assert.Empty(_http.Calls);
        }

        [Fact]
        public async Task DoiMa_LoiMang_QuaGio_AppleLoi_SaiKhoa_PhanHoiHong_503()
        {
            UseSigningKey();
            _http.Throw(new HttpRequestException())
                .Throw(new TaskCanceledException())
                .Reply(HttpStatusCode.BadGateway)
                .Reply(HttpStatusCode.BadRequest, new { error = "invalid_client" })
                .Reply(HttpStatusCode.OK, "null");

            for (var i = 0; i < 5; i++)
                await AssertUnavailableAsync(() => _service.ExchangeCodeAsync("ma", BundleId, null, null));
            Assert.Equal(5, _http.Calls.Count);
        }

        [Fact]
        public async Task ThuHoi_DungClientIdDaLuu_LapLaiVanDat()
        {
            UseSigningKey();
            _http.Reply(HttpStatusCode.OK).Reply(HttpStatusCode.OK);

            await _service.RevokeTokenAsync("refresh", ServicesId);
            await _service.RevokeTokenAsync("refresh", ServicesId);

            Assert.All(_http.Calls, call =>
            {
                Assert.Equal(RevokeUrl, call.Url);
                Assert.Equal(ServicesId, call.Form["client_id"]);
                Assert.Equal("refresh", call.Form["token"]);
                Assert.Equal("refresh_token", call.Form["token_type_hint"]);
            });
        }

        [Fact]
        public async Task ThuHoi_KhongDuoc_503()
        {
            UseSigningKey();
            _http.Reply(HttpStatusCode.BadRequest, new { error = "invalid_client" }).Throw(new HttpRequestException());

            await AssertUnavailableAsync(() => _service.RevokeTokenAsync("refresh", BundleId));
            await AssertUnavailableAsync(() => _service.RevokeTokenAsync("refresh", BundleId));
        }

        private static string Sha256Hex(string value) => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(value)));

        private string CreateToken(
            string issuer = Issuer,
            string audience = BundleId,
            DateTime? expires = null,
            string? nonce = null,
            RSA? signWith = null,
            bool includeEmail = true)
        {
            var claims = new List<Claim> { new("sub", "apple-sub-1") };
            if (includeEmail)
            {
                claims.Add(new Claim("email", "an@privaterelay.appleid.com"));
                claims.Add(new Claim("email_verified", "true"));
                claims.Add(new Claim("is_private_email", "true"));
            }
            if (nonce is not null)
                claims.Add(new Claim("nonce", nonce));

            return _issuer.Sign(issuer, audience, claims, expires, signWith);
        }

        [Fact]
        public async Task TokenHopLe_CoNonce_TraThongTin()
        {
            var info = await _service.ValidateIdentityTokenAsync(CreateToken(nonce: Sha256Hex(RawNonce)), RawNonce);

            Assert.NotNull(info);
            Assert.Equal("apple-sub-1", info!.Sub);
            Assert.Equal("an@privaterelay.appleid.com", info.Email);
            Assert.True(info.EmailVerified);
            Assert.True(info.IsPrivateEmail);
        }

        [Fact]
        public async Task TokenHopLe_KhongNonce_TraThongTin()
        {
            var info = await _service.ValidateIdentityTokenAsync(CreateToken(), rawNonce: null);

            Assert.NotNull(info);
        }

        [Fact]
        public async Task SaiNonce_TraNull()
        {
            Assert.Null(await _service.ValidateIdentityTokenAsync(CreateToken(nonce: Sha256Hex(RawNonce)), "khac"));
        }

        [Fact]
        public async Task TokenCoNonce_AppKhongGuiNonce_TraNull()
        {
            Assert.Null(await _service.ValidateIdentityTokenAsync(CreateToken(nonce: Sha256Hex(RawNonce)), rawNonce: null));
        }

        [Fact]
        public async Task TokenKhongNonce_AppGuiNonce_TraNull()
        {
            Assert.Null(await _service.ValidateIdentityTokenAsync(CreateToken(), RawNonce));
        }

        [Fact]
        public async Task SaiAud_TraNull()
        {
            Assert.Null(await _service.ValidateIdentityTokenAsync(CreateToken(audience: "com.khac.app"), null));
        }

        [Fact]
        public async Task SaiIss_TraNull()
        {
            Assert.Null(await _service.ValidateIdentityTokenAsync(CreateToken(issuer: "https://evil.example.com"), null));
        }

        [Fact]
        public async Task HetHan_TraNull()
        {
            Assert.Null(await _service.ValidateIdentityTokenAsync(CreateToken(expires: DateTime.UtcNow.AddMinutes(-1)), null));
        }

        [Fact]
        public async Task KyBangKhoaKhac_TraNull()
        {
            using var other = RSA.Create(2048);
            Assert.Null(await _service.ValidateIdentityTokenAsync(CreateToken(signWith: other), null));
        }

        [Fact]
        public async Task ChuoiKhongPhaiJwt_TraNull()
        {
            Assert.Null(await _service.ValidateIdentityTokenAsync("khong-phai-jwt", null));
        }
    }
}
