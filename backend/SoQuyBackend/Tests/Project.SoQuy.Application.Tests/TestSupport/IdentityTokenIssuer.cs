using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using Moq;
using Project.SoQuy.Integration.IdentityTokens;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Http.Clients;

namespace Project.SoQuy.Application.Tests.TestSupport
{
    /// <summary>
    /// Giả nhà cung cấp danh tính: ký ID token bằng khoá RSA tự tạo và trả khoá công khai qua <c>IBaseHttpClient</c> giả
    /// </summary>
    internal sealed class IdentityTokenIssuer
    {
        public const string Kid = "test-kid";

        private readonly RSA _rsa = RSA.Create(2048);

        public Mock<IBaseHttpClient> Http { get; } = new();
        public Mock<ILazyloadProvider> Provider { get; } = new();

        public IdentityTokenIssuer(string keysUrl)
        {
            IdentityTokenValidator.ResetKeyCacheForTests();
            ServeKeys(keysUrl);

            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            Provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            Provider.Setup(x => x.LazyGetRequiredService<IBaseHttpClient>()).Returns(Http.Object);
            Provider.Setup(x => x.LazyGetRequiredService<IIdentityTokenValidator>()).Returns(new IdentityTokenValidator(Provider.Object));
        }

        public void ServeKeys(string keysUrl)
        {
            var p = _rsa.ExportParameters(false);
            Http.Setup(x => x.GetAsync<PublicKeySet>(keysUrl, It.IsAny<Dictionary<string, string>?>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync(new PublicKeySet
                {
                    Keys = [new PublicKey { Kty = "RSA", Kid = Kid, Alg = "RS256", Use = "sig", N = Base64UrlEncoder.Encode(p.Modulus), E = Base64UrlEncoder.Encode(p.Exponent) }],
                });
        }

        public void FailKeys(Exception exception) =>
            Http.Setup(x => x.GetAsync<PublicKeySet>(It.IsAny<string>(), It.IsAny<Dictionary<string, string>?>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(exception);

        public void VerifyKeysFetched(Times times) =>
            Http.Verify(x => x.GetAsync<PublicKeySet>(It.IsAny<string>(), It.IsAny<Dictionary<string, string>?>(), It.IsAny<CancellationToken>()), times);

        public string Sign(string issuer, string audience, IEnumerable<Claim> claims, DateTime? expires = null, RSA? signWith = null, string kid = Kid)
        {
            var exp = expires ?? DateTime.UtcNow.AddMinutes(10);
            var token = new JwtSecurityToken(issuer, audience, claims, notBefore: exp.AddMinutes(-20), expires: exp,
                signingCredentials: new SigningCredentials(new RsaSecurityKey(signWith ?? _rsa) { KeyId = kid }, SecurityAlgorithms.RsaSha256));
            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
