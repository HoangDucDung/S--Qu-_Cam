using System.Security.Claims;
using System.Security.Cryptography;
using Moq;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Integration.Google.Services;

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

        private readonly IdentityTokenIssuer _issuer = new(KeysUrl);
        private readonly GoogleService _service;

        public GoogleServiceTests()
        {
            var config = new Mock<IGoogleConfig>();
            config.SetupGet(x => x.KeysUrl).Returns(KeysUrl);
            config.SetupGet(x => x.Issuers).Returns([Issuer, "accounts.google.com"]);
            config.SetupGet(x => x.ClientIds).Returns([ClientId]);
            config.SetupGet(x => x.KeysLifetime).Returns(TimeSpan.FromHours(1));
            config.SetupGet(x => x.ClockSkew).Returns(TimeSpan.FromSeconds(15));
            _issuer.Provider.Setup(x => x.LazyGetRequiredService<IGoogleConfig>()).Returns(config.Object);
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
    }
}
