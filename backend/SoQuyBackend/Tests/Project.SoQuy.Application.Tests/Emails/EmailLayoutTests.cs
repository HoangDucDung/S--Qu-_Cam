using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Libs.Emails;

namespace Project.SoQuy.Application.Tests.Emails
{
    /// <summary>
    /// Email mã xác thực: nội dung <c>AuthEmailConstants</c> + khung <c>EmailLayout</c> — tiêu đề theo loại,
    /// có mã + thời hạn ở cả HTML và chữ thuần, escape tên
    /// </summary>
    public class EmailLayoutTests
    {
        private const string Code = "123456";
        
        private static RenderedEmail Build(AuthEmailKind kind, string? name) =>
            EmailLayout.Render(AuthEmailConstants.Of(kind), Code, name);

        [Theory]
        [InlineData(AuthEmailKind.VerifyEmail, "Xác thực email Sổ Quỹ")]
        [InlineData(AuthEmailKind.ResendVerification, "Mã xác thực mới Sổ Quỹ")]
        [InlineData(AuthEmailKind.LoginTwoFactor, "Mã đăng nhập Sổ Quỹ")]
        [InlineData(AuthEmailKind.EnableTwoFactor, "Kích hoạt xác thực 2 lớp Sổ Quỹ")]
        [InlineData(AuthEmailKind.ResetPasswordCode, "Mã đặt lại mật khẩu Sổ Quỹ")]
        public void MoiLoai_TieuDeDung_CoMaVaThoiHan(AuthEmailKind kind, string subject)
        {
            var message = Build(kind, "An");

            Assert.Equal(subject, message.Subject);
            Assert.Contains(Code, message.HtmlBody);
            Assert.Contains(Code, message.TextBody);
            Assert.Contains("Mã có hiệu lực trong 3 phút.", message.HtmlBody);
            Assert.Contains("Mã có hiệu lực trong 3 phút.", message.TextBody);
            Assert.Contains("Xin chào An,", message.HtmlBody);
            Assert.Contains("Xin chào An,", message.TextBody);
        }

        [Theory]
        [InlineData(AuthEmailKind.VerifyEmail)]
        [InlineData(AuthEmailKind.ResendVerification)]
        public void EmailDangKy_NhacBoQuaNeuKhongPhaiBan(AuthEmailKind kind)
        {
            var message = Build(kind, null);

            Assert.Contains("hãy bỏ qua email này", message.HtmlBody);
            Assert.Contains("hãy bỏ qua email này", message.TextBody);
            Assert.DoesNotContain("đổi mật khẩu", message.TextBody);
        }

        [Theory]
        [InlineData(AuthEmailKind.LoginTwoFactor)]
        [InlineData(AuthEmailKind.EnableTwoFactor)]
        public void EmailBaoMat_KhuyenDoiMatKhau(AuthEmailKind kind)
        {
            var message = Build(kind, null);

            Assert.Contains("hãy đổi mật khẩu ngay", message.HtmlBody);
            Assert.Contains("hãy đổi mật khẩu ngay", message.TextBody);
        }

        [Theory]
        [InlineData(null)]
        [InlineData("")]
        [InlineData("   ")]
        public void KhongCoTen_LoiChaoChung(string? name)
        {
            var message = Build(AuthEmailKind.VerifyEmail, name);

            Assert.Contains("Xin chào,", message.HtmlBody);
            Assert.Contains("Xin chào,", message.TextBody);
        }

        [Fact]
        public void TenCoKyTuHtml_DuocEscape()
        {
            var message = Build(AuthEmailKind.VerifyEmail, "<b>An & Bình</b>");

            Assert.Contains("&lt;b&gt;An &amp; B", message.HtmlBody);
            Assert.DoesNotContain("<b>An", message.HtmlBody);
            // Bản chữ thuần không phải HTML → giữ nguyên tên
            Assert.Contains("Xin chào <b>An & Bình</b>,", message.TextBody);
        }

        [Fact]
        public void Html_LaTaiLieuDayDu_MauSangCoDinh()
        {
            var message = Build(AuthEmailKind.LoginTwoFactor, "An");

            Assert.StartsWith("<!DOCTYPE html>", message.HtmlBody);
            Assert.Contains("charset=\"utf-8\"", message.HtmlBody);
            Assert.Contains("name=\"color-scheme\" content=\"light\"", message.HtmlBody);
            Assert.Contains("Sổ Quỹ", message.HtmlBody);
        }

        // ---- Email mật khẩu mới ----

        private const string Password = "Ab3dEf7hJk";

        private static RenderedEmail BuildPassword(string? name) => EmailLayout.RenderTemporaryPassword(
            AuthEmailConstants.TemporaryPassword, Password, AuthEmailConstants.TemporaryPasswordAdvice, name);

        [Fact]
        public void MatKhauMoi_CoMatKhauVaLoiKhuyenDoiMatKhau_KhongCoDongHieuLucMa()
        {
            var message = BuildPassword("An");

            Assert.Equal("Mật khẩu mới Sổ Quỹ", message.Subject);
            foreach (var body in new[] { message.HtmlBody, message.TextBody })
            {
                Assert.Contains(Password, body);
                Assert.Contains("Mật khẩu mới", body);
                Assert.Contains("Hồ sơ → Đổi mật khẩu", body);
                Assert.Contains("Xin chào An,", body);
                Assert.DoesNotContain("Mã có hiệu lực", body);
                Assert.DoesNotContain("Mã xác thực", body);
            }
            Assert.Contains("Mật khẩu mới: " + Password, message.TextBody);
        }

        [Fact]
        public void MatKhauMoi_DongXemTruocKhongChuaMatKhau()
        {
            var message = BuildPassword("An");

            Assert.Contains("Mật khẩu mới cho tài khoản Sổ Quỹ của bạn", message.HtmlBody);
            // Mật khẩu chỉ xuất hiện đúng một lần trong HTML (ô mật khẩu), không nằm ở dòng xem trước
            Assert.Single(System.Text.RegularExpressions.Regex.Matches(message.HtmlBody, Password));
        }

        [Fact]
        public void MatKhauMoi_TenDuocEscape()
        {
            var message = BuildPassword("<b>An</b>");

            Assert.Contains("&lt;b&gt;An", message.HtmlBody);
            Assert.DoesNotContain("<b>An", message.HtmlBody);
        }
    }
}
