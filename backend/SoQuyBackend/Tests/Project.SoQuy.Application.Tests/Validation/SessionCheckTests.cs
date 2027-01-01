using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Moq;
using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Domain.Share.Models.Auths;
using Project.SoQuy.Host.Base.Base.Configurations;

namespace Project.SoQuy.Application.Tests.Validation
{
    /// <summary>
    /// Kiểm phiên ở mỗi request có token, chạy qua JwtBearer thật: đăng xuất xong là access token hết dùng
    /// </summary>
    public class SessionCheckTests
    {
        private static readonly string Secret = new('k', 64);

        private readonly Guid _userId = Guid.NewGuid();
        private readonly Guid _sessionId = Guid.NewGuid();
        private readonly Mock<IAccountStatusChecker> _checker = new();

        private async Task<AuthenticateResult> AuthenticateAsync(bool withSession = true)
        {
            var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["AuthConfig:SecretKey"] = Secret, ["AuthConfig:Issuer"] = "SoQuy", ["AuthConfig:Audience"] = "SoQuy",
            }).Build();
            var services = new ServiceCollection();
            services.AddLogging();
            services.AddSingleton<IConfiguration>(configuration);
            services.AddSingleton(_checker.Object);
            JwtConfiguration.ConfigureJwt(services, configuration);
            await using var provider = services.BuildServiceProvider();

            var claims = new List<Claim> { new(ClaimTypes.NameIdentifier, _userId.ToString()) };
            if (withSession) claims.Add(new Claim(JwtRegisteredClaimNames.Sid, _sessionId.ToString()));
            var token = new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken("SoQuy", "SoQuy", claims, expires: DateTime.UtcNow.AddHours(1),
                signingCredentials: new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(Secret)), SecurityAlgorithms.HmacSha256)));

            var context = new DefaultHttpContext { RequestServices = provider };
            context.Request.Headers.Authorization = $"Bearer {token}";
            return await context.AuthenticateAsync();
        }

        [Theory]
        [InlineData(SessionStatus.Active, true)]
        [InlineData(SessionStatus.Revoked, false)]
        [InlineData(SessionStatus.Suspended, false)]
        public async Task TheoTrangThaiPhien(SessionStatus status, bool allowed)
        {
            _checker.Setup(x => x.GetSessionStatusAsync(_userId, _sessionId, It.IsAny<CancellationToken>())).ReturnsAsync(status);

            Assert.Equal(allowed, (await AuthenticateAsync()).Succeeded);
            _checker.Verify(x => x.GetSessionStatusAsync(_userId, _sessionId, It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task TokenCuKhongCoSid_TuChoi()
        {
            Assert.False((await AuthenticateAsync(withSession: false)).Succeeded);
        }
    }
}
