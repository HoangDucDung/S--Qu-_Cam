using Project.SoQuy.Libs.Emails;

namespace Project.SoQuy.Application.Tests.Emails
{
    /// <summary>
    /// Khung email mã xác thực <c>EmailLayout</c>: có mã + thời hạn ở cả HTML và chữ thuần, escape tên
    /// </summary>
    public class EmailLayoutTests
    {
        private const string Code = "123456";
        private static readonly EmailTemplateContent Content = new(
            "Mã xác thực Sổ Quỹ", "Mã của bạn", "Bạn vừa yêu cầu một mã.", "Nếu không phải bạn yêu cầu, hãy bỏ qua email này.");

        private static RenderedEmail Build(string? name) => EmailLayout.Render(Content, Code, name);

        [Fact]
        public void CoTieuDe_Ma_ThoiHan_LoiChao_OCaHaiBan()
        {
            var message = Build("An");

            Assert.Equal(Content.Subject, message.Subject);
            foreach (var body in new[] { message.HtmlBody, message.TextBody })
            {
                Assert.Contains(Code, body);
                Assert.Contains("Mã có hiệu lực trong 3 phút.", body);
                Assert.Contains("Xin chào An,", body);
                Assert.Contains(Content.Intro, body);
                Assert.Contains(Content.Warning, body);
            }
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void KhongCoTen_LoiChaoChung(string? name)
        {
            var message = Build(name);

            Assert.Contains("Xin chào,", message.HtmlBody);
            Assert.Contains("Xin chào,", message.TextBody);
        }

        [Fact]
        public void TenCoKyTuHtml_DuocEscape()
        {
            var message = Build("<b>An & Bình</b>");

            Assert.Contains("&lt;b&gt;An &amp; B", message.HtmlBody);
            Assert.DoesNotContain("<b>An", message.HtmlBody);
            // Bản chữ thuần không phải HTML → giữ nguyên tên
            Assert.Contains("Xin chào <b>An & Bình</b>,", message.TextBody);
        }

        [Fact]
        public void Html_LaTaiLieuDayDu_MauSangCoDinh()
        {
            var message = Build("An");

            Assert.StartsWith("<!DOCTYPE html>", message.HtmlBody);
            Assert.Contains("charset=\"utf-8\"", message.HtmlBody);
            Assert.Contains("name=\"color-scheme\" content=\"light\"", message.HtmlBody);
            Assert.Contains("Sổ Quỹ", message.HtmlBody);
        }
    }
}
