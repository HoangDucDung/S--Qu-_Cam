using System.Net;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Services.Base;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Base
{
    /// <summary>
    /// Văn bản pháp lý công khai — đọc tài nguyên nhúng thật, không I/O ngoài
    /// </summary>
    public class LegalDocumentServiceTests
    {
        private readonly LegalDocumentService _service;

        public LegalDocumentServiceTests()
        {
            var provider = new Mock<ILazyloadProvider>();
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            _service = new LegalDocumentService(provider.Object);
        }

        public static TheoryData<string, string> AllDocuments()
        {
            var data = new TheoryData<string, string>();
            foreach (var key in LegalConstants.Keys)
                foreach (var lang in LegalConstants.Languages)
                    data.Add(key, lang);
            return data;
        }

        [Theory]
        [MemberData(nameof(AllDocuments))]
        public async Task GetHtml_MoiKeyMoiNgonNgu_TraTrangHoanChinhDungNgonNgu(string key, string lang)
        {
            var html = await _service.GetHtmlAsync(key, lang);

            Assert.StartsWith("<!doctype html>", html.TrimStart(), StringComparison.OrdinalIgnoreCase);
            Assert.Contains($"<html lang=\"{lang}\"", html);
            Assert.Contains("Sổ Quỹ", html);
            Assert.Contains("support@soquy.example", html);
        }

        [Theory]
        [MemberData(nameof(AllDocuments))]
        public async Task GetHtml_KhongChuaNoiDungSaiHoacTaiNguyenNgoai(string key, string lang)
        {
            var html = await _service.GetHtmlAsync(key, lang);

            // Không script / tài nguyên bên thứ ba
            string[] forbidden = ["<script", "AdMob", "IDFA", "AAID", "affiliate", "Affiliate",
                "fonts.googleapis", "src=\"http", "src=\"//", "<link rel=\"stylesheet\""];
            foreach (var word in forbidden)
                Assert.DoesNotContain(word, html);
        }

        [Fact]
        public async Task GetHtml_KeyKhongPhanBietHoaThuongVaKhoangTrang()
        {
            var lower = await _service.GetHtmlAsync("privacy", "vi");

            Assert.Equal(lower, await _service.GetHtmlAsync(" PRIVACY ", "vi"));
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("fr")]
        [InlineData("vi-VN")]
        public async Task GetHtml_NgonNguThieuHoacKhongHoTro_TraBanTiengViet(string? lang)
        {
            var vi = await _service.GetHtmlAsync("terms", "vi");

            Assert.Equal(vi, await _service.GetHtmlAsync("terms", lang));
        }

        [Fact]
        public async Task GetHtml_NgonNguKhongPhanBietHoaThuong()
        {
            var en = await _service.GetHtmlAsync("terms", "en");

            Assert.Equal(en, await _service.GetHtmlAsync("terms", "EN"));
            Assert.NotEqual(en, await _service.GetHtmlAsync("terms", "vi"));
        }

        [Theory]
        [InlineData("abc")]
        [InlineData("")]
        [InlineData("   ")]
        [InlineData("privacy.vi")]
        public async Task GetHtml_KeyKhongHoTro_Nem3130Va404(string key)
        {
            var ex = await Assert.ThrowsAsync<BusinessException>(() => _service.GetHtmlAsync(key, "vi"));

            Assert.Equal(ErrorCode.LegalDocumentNotFound, ex.ErrorCode);
            Assert.Equal(HttpStatusCode.NotFound, ex.StatusCode);
        }
    }
}
