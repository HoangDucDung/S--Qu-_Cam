using System.Net;
using System.Security.Claims;
using System.Security.Cryptography;
using Moq;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Integration.Google.Services;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Integrations
{
    /// <summary>
    /// Kiểm ID token Google tại máy chủ
    /// </summary>
    [Collection(IdentityTokenCollection.Name)]
    public class GoogleServiceTests
    {
        private const string Issuer = "https://accounts.google.com";
        private const string KeysUrl = "https://google.example.test/certs";
        private const string ClientId = "soquy.apps.googleusercontent.com";
        private const string OtherClientId = "soquy-khac.apps.googleusercontent.com";
        private const string TokenUrl = "https://google.example.test/token";
        private const string RevokeUrl = "https://google.example.test/revoke";

        private readonly IdentityTokenIssuer _issuer = new(KeysUrl);
        private readonly GoogleService _service;
        private readonly FakeHttpHandler _http = new();
        private readonly Mock<IGoogleConfig> _config = new();

        public GoogleServiceTests()
        {
            var config = _config;
            config.SetupGet(x => x.KeysUrl).Returns(KeysUrl);
            config.SetupGet(x => x.Issuers).Returns([Issuer, "accounts.google.com"]);
            config.SetupGet(x => x.ClientIds).Returns([ClientId, OtherClientId]);
            config.SetupGet(x => x.ClientSecret).Returns("bi-mat");
            config.SetupGet(x => x.TokenUrl).Returns(TokenUrl);
            config.SetupGet(x => x.RevokeUrl).Returns(RevokeUrl);
            config.SetupGet(x => x.KeysLifetime).Returns(TimeSpan.FromHours(1));
            config.SetupGet(x => x.ClockSkew).Returns(TimeSpan.FromSeconds(15));
            _issuer.Provider.Setup(x => x.LazyGetRequiredService<IGoogleConfig>()).Returns(config.Object);
            var clients = new Mock<IHttpClientFactory>();
            clients.Setup(x => x.CreateClient("GoogleToken")).Returns(() => new HttpClient(_http, disposeHandler: false));
            _issuer.Provider.Setup(x => x.LazyGetRequiredService<IHttpClientFactory>()).Returns(clients.Object);
            _service = new GoogleService(_issuer.Provider.Object);
        }

        private string Token(string issuer = Issuer, string audience = ClientId, string emailVerified = "true", DateTime? expires = null, RSA? signWith = null) =>
            _issuer.Sign(issuer, audience,
                [new Claim("sub", "google-1"), new Claim("email", "an@example.com"), new Claim("name", "Nguyễn An"),
                 new Claim("email_verified", emailVerified, ClaimValueTypes.Boolean), new Claim("picture", "https://example.com/a.jpg")],
                expires, signWith);

        [Theory]
        [InlineData("https://accounts.google.com")]
        [InlineData("accounts.google.com")]
        public async Task TokenHopLe_TraTenVaEmail(string issuer)
        {
            var info = await _service.ValidateIdTokenAsync(Token(issuer));

            Assert.NotNull(info);
            Assert.Equal("google-1", info!.Sub);
            Assert.Equal("Nguyễn An", info.Name);
            Assert.Equal("an@example.com", info.Email);
            Assert.True(info.EmailVerified);
        }

        [Fact]
        public async Task EmailChuaXacMinh_DuocGiuNguyenCo()
        {
            Assert.False((await _service.ValidateIdTokenAsync(Token(emailVerified: "false")))!.EmailVerified);
        }

        /// <summary>Hồi quy: trước đây không kiểm <c>aud</c>, ID token cấp cho ứng dụng khác vẫn đăng nhập được</summary>
        [Fact]
        public async Task TokenCapChoUngDungKhac_TuChoi()
        {
            Assert.Null(await _service.ValidateIdTokenAsync(Token(audience: "ung-dung-khac.apps.googleusercontent.com")));
        }

        [Fact]
        public async Task SaiIss_HetHan_SaiChuKy_KhongPhaiJwt_TuChoi()
        {
            using var other = RSA.Create(2048);

            Assert.Null(await _service.ValidateIdTokenAsync(Token(issuer: "https://evil.example.com")));
            Assert.Null(await _service.ValidateIdTokenAsync(Token(expires: DateTime.UtcNow.AddMinutes(-1))));
            Assert.Null(await _service.ValidateIdTokenAsync(Token(signWith: other)));
            Assert.Null(await _service.ValidateIdTokenAsync("khong-phai-jwt"));
        }

        // ---------- Đổi mã ủy quyền ----------

        private static async Task AssertUnavailableAsync(Func<Task> action)
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(action);
            Assert.Equal(ErrorCode.ExternalProviderUnavailable, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.ServiceUnavailable, ex.StatusCode);
        }

        [Theory]
        [InlineData("")]                      // app
        [InlineData("https://soquy.test")]    // trang web
        public async Task DoiMa_Dung_TraDanhTinhVaToken(string redirectUri)
        {
            _http.Reply(HttpStatusCode.OK, new { id_token = Token(), refresh_token = "refresh", access_token = "access" });

            var grant = await _service.ExchangeCodeAsync("ma-dung", redirectUri);

            Assert.Equal(("google-1", ClientId, "refresh"), (grant!.Subject, grant.ClientId, grant.RefreshToken));
            var (url, form) = Assert.Single(_http.Calls);
            Assert.Equal(TokenUrl, url);
            Assert.Equal(ClientId, form["client_id"]);
            Assert.Equal("bi-mat", form["client_secret"]);
            Assert.Equal("ma-dung", form["code"]);
            Assert.Equal("authorization_code", form["grant_type"]);
            // Google đòi có redirect_uri kể cả khi rỗng
            Assert.Equal(redirectUri, form["redirect_uri"]);
        }

        [Fact]
        public async Task DoiMa_KhongCoRefreshToken_VanXacNhanDuoc()
        {
            _http.Reply(HttpStatusCode.OK, new { id_token = Token() });

            Assert.Null((await _service.ExchangeCodeAsync("ma-dung", ""))!.RefreshToken);
        }

        [Theory]
        [InlineData("invalid_grant")]
        [InlineData("redirect_uri_mismatch")]
        public async Task DoiMa_GoogleTuChoiMa_TraNull(string error)
        {
            _http.Reply(HttpStatusCode.BadRequest, new { error });

            Assert.Null(await _service.ExchangeCodeAsync("ma-sai", ""));
        }

        [Fact]
        public async Task DoiMa_IdTokenSaiUngDungHoacThieu_TraNull()
        {
            // Thuộc danh sách ClientIds nhưng không phải client vừa đổi mã
            _http.Reply(HttpStatusCode.OK, new { id_token = Token(audience: OtherClientId), refresh_token = "refresh" })
                .Reply(HttpStatusCode.OK, new { refresh_token = "refresh" });

            Assert.Null(await _service.ExchangeCodeAsync("ma", ""));
            Assert.Null(await _service.ExchangeCodeAsync("ma", ""));
        }

        [Fact]
        public async Task DoiMa_ThieuClientSecret_503_KhongGoiGoogle()
        {
            _config.SetupGet(x => x.ClientSecret).Returns("");

            await AssertUnavailableAsync(() => _service.ExchangeCodeAsync("ma", ""));
            Assert.Empty(_http.Calls);
        }

        [Fact]
        public async Task DoiMa_LoiMang_QuaGio_GoogleLoi_SaiKhoa_PhanHoiHong_503()
        {
            _http.Throw(new HttpRequestException())
                .Throw(new TaskCanceledException())
                .Reply(HttpStatusCode.InternalServerError)
                .Reply(HttpStatusCode.Unauthorized, new { error = "invalid_client" })
                .Reply(HttpStatusCode.OK, "{");

            for (var i = 0; i < 5; i++)
                await AssertUnavailableAsync(() => _service.ExchangeCodeAsync("ma", ""));
            Assert.Equal(5, _http.Calls.Count);
        }

        // ---------- Ngắt quyền ----------

        [Fact]
        public async Task ThuHoi_Dung_VaLapLaiVanDat()
        {
            _http.Reply(HttpStatusCode.OK).Reply(HttpStatusCode.BadRequest, new { error = "invalid_token" });

            await _service.RevokeTokenAsync("refresh");
            await _service.RevokeTokenAsync("refresh");

            Assert.All(_http.Calls, call =>
            {
                Assert.Equal(RevokeUrl, call.Url);
                Assert.Equal("refresh", call.Form["token"]);
            });
        }

        [Fact]
        public async Task ThuHoi_KhongDuoc_503()
        {
            _http.Reply(HttpStatusCode.BadRequest, new { error = "invalid_request" }).Reply(HttpStatusCode.ServiceUnavailable).Throw(new HttpRequestException());

            for (var i = 0; i < 3; i++)
                await AssertUnavailableAsync(() => _service.RevokeTokenAsync("refresh"));
        }
    }
}
