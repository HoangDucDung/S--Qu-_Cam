using System.Net;
using System.Security.Claims;
using Moq;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Integration.IdentityTokens;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Integrations
{
    /// <summary>
    /// Kiểm ID token dùng chung: lưu khoá công khai và cách xử lý khi nhà cung cấp lỗi
    /// </summary>
    [Collection(IdentityTokenCollection.Name)]
    public class IdentityTokenValidatorTests
    {
        private const string Issuer = "https://identity.example.test";
        private const string KeysUrl = Issuer + "/keys";
        private const string ClientId = "client-1";

        private static readonly IdentityTokenRules Rules = new("Test", KeysUrl, [Issuer], [ClientId], TimeSpan.FromHours(1), TimeSpan.FromSeconds(15));

        private readonly IdentityTokenIssuer _issuer = new(KeysUrl);
        private readonly IdentityTokenValidator _validator;

        public IdentityTokenValidatorTests() => _validator = new IdentityTokenValidator(_issuer.Provider.Object);

        private string Token(string kid = IdentityTokenIssuer.Kid) => _issuer.Sign(Issuer, ClientId, [new Claim("sub", "user-1")], kid: kid);

        [Fact]
        public async Task KhoaDuocLuu_KhongTaiLaiMoiLan()
        {
            Assert.NotNull(await _validator.ValidateAsync(Token(), Rules));
            Assert.NotNull(await _validator.ValidateAsync(Token(), Rules));

            _issuer.VerifyKeysFetched(Times.Once());
        }

        [Fact]
        public async Task KidLaNgayKhiVuaTai_TuChoi_KhongGoiRaNgoaiThem()
        {
            await _validator.ValidateAsync(Token(), Rules);

            Assert.Null(await _validator.ValidateAsync(Token(kid: "bia-dat"), Rules));
            _issuer.VerifyKeysFetched(Times.Once());
        }

        public static TheoryData<Exception> Outages => new()
        {
            new HttpRequestException("mất mạng"),
            new TaskCanceledException("quá thời gian"),
            new System.Text.Json.JsonException("trang lỗi HTML"),
        };

        [Theory]
        [MemberData(nameof(Outages))]
        public async Task KhongTaiDuocKhoa_ChuaCoKhoaCu_503_1025(Exception outage)
        {
            _issuer.FailKeys(outage);

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _validator.ValidateAsync(Token(), Rules));

            Assert.Equal(ErrorCode.ExternalProviderUnavailable, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.ServiceUnavailable, ex.StatusCode);
        }

        [Fact]
        public async Task DanhSachKhoaRong_503_1025()
        {
            _issuer.Http.Setup(x => x.GetAsync<PublicKeySet>(KeysUrl, It.IsAny<Dictionary<string, string>?>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync(new PublicKeySet());

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _validator.ValidateAsync(Token(), Rules));

            Assert.Equal(ErrorCode.ExternalProviderUnavailable, ex.ErrorCode);
        }

        [Fact]
        public async Task KhongTaiDuocKhoa_ConKhoaCuDungKid_VanKiemDuoc()
        {
            await _validator.ValidateAsync(Token(), Rules);
            IdentityTokenValidator.ExpireKeyCacheForTests();
            _issuer.FailKeys(new HttpRequestException("mất mạng"));

            Assert.NotNull(await _validator.ValidateAsync(Token(), Rules));
            await Assert.ThrowsAsync<BusinessException>(() => _validator.ValidateAsync(Token(kid: "kid-khac"), Rules));
        }

        [Fact]
        public async Task NguoiDungHuyYeuCau_KhongBaoNhaCungCapLoi()
        {
            using var canceled = new CancellationTokenSource();
            await canceled.CancelAsync();

            await Assert.ThrowsAnyAsync<OperationCanceledException>(() => _validator.ValidateAsync(Token(), Rules, canceled.Token));
        }

        [Fact]
        public async Task ChuaCauHinhClientId_TuChoiMoiToken()
        {
            Assert.Null(await _validator.ValidateAsync(Token(), Rules with { Audiences = [] }));
            _issuer.VerifyKeysFetched(Times.Never());
        }

        [Fact]
        public async Task ThieuSub_TuChoi()
        {
            Assert.Null(await _validator.ValidateAsync(_issuer.Sign(Issuer, ClientId, []), Rules));
        }
    }
}
