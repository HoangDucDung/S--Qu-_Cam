using System.Net;

namespace Project.SoQuy.Libs.Emails
{
    /// <summary>
    /// Khung email mã xác thực / mật khẩu mới mang nhận diện Sổ Quỹ: một bố cục HTML chung + bản chữ thuần.
    /// HTML dùng bảng + CSS inline (Gmail / Outlook bỏ thẻ style), không ảnh từ xa, màu chữ tường minh để chế độ tối
    /// của ứng dụng mail vẫn đọc được. Nội dung chữ của <see cref="EmailTemplateContent"/> là hằng tin cậy (không escape);
    /// CHỈ dữ liệu người dùng (tên) được HtmlEncode.
    /// </summary>
    public static class EmailLayout
    {
        /// <summary>Thời hạn tối thiểu chắc chắn của mã TOTP provider "Email" của Identity (bước 3 phút — research R4)</summary>
        public const int CodeValidityMinutes = 3;

        /// <summary>Dựng email từ nội dung + mã; <paramref name="displayName"/> rỗng → lời chào chung "Xin chào,"</summary>
        public static RenderedEmail Render(EmailTemplateContent content, string code, string? displayName)
        {
            var name = displayName?.Trim();
            var textGreeting = string.IsNullOrEmpty(name) ? "Xin chào," : $"Xin chào {name},";
            var htmlGreeting = string.IsNullOrEmpty(name) ? "Xin chào," : $"Xin chào {WebUtility.HtmlEncode(name)},";

            var slots = new ValueSlots(
                Preheader: $"Mã xác thực Sổ Quỹ của bạn: {code}",
                Label: "Mã xác thực",
                Note: ValidityLine,
                DoNotShare: "Đừng chia sẻ mã này với bất kỳ ai, kể cả nhân viên Sổ Quỹ.",
                FontSize: 32,
                LetterSpacing: 8);
            return new RenderedEmail(content.Subject, RenderHtml(content, htmlGreeting, code, slots), RenderText(content, textGreeting, code, slots));
        }

        /// <summary>
        /// Dựng email gửi MẬT KHẨU MỚI (quên mật khẩu): cùng khung, nhãn "Mật khẩu mới", dưới mật khẩu là
        /// <paramref name="advice"/> (lời khuyên đổi lại mật khẩu) thay cho dòng hiệu lực mã. Dòng xem trước trong hộp thư
        /// KHÔNG chứa mật khẩu.
        /// </summary>
        public static RenderedEmail RenderTemporaryPassword(EmailTemplateContent content, string password, string advice, string? displayName)
        {
            var name = displayName?.Trim();
            var textGreeting = string.IsNullOrEmpty(name) ? "Xin chào," : $"Xin chào {name},";
            var htmlGreeting = string.IsNullOrEmpty(name) ? "Xin chào," : $"Xin chào {WebUtility.HtmlEncode(name)},";

            var slots = new ValueSlots(
                Preheader: "Mật khẩu mới cho tài khoản Sổ Quỹ của bạn",
                Label: "Mật khẩu mới",
                Note: advice,
                DoNotShare: "Đừng chia sẻ mật khẩu này với bất kỳ ai, kể cả nhân viên Sổ Quỹ.",
                FontSize: 24,
                LetterSpacing: 3);
            var htmlPassword = WebUtility.HtmlEncode(password);
            return new RenderedEmail(content.Subject, RenderHtml(content, htmlGreeting, htmlPassword, slots), RenderText(content, textGreeting, password, slots));
        }

        private static string ValidityLine => $"Mã có hiệu lực trong {CodeValidityMinutes} phút.";

        /// <summary>Phần đổi theo loại email quanh ô giá trị (mã / mật khẩu)</summary>
        private sealed record ValueSlots(string Preheader, string Label, string Note, string DoNotShare, int FontSize, int LetterSpacing);

        private static string RenderText(EmailTemplateContent c, string greeting, string code, ValueSlots s) => $"""
            {greeting}

            {c.Intro}

            {s.Label}: {code}

            {s.Note} {s.DoNotShare}
            {c.Warning}

            —
            Sổ Quỹ
            Email tự động, vui lòng không trả lời.
            """;

        private static string RenderHtml(EmailTemplateContent c, string greeting, string code, ValueSlots s) => $$"""
            <!DOCTYPE html>
            <html lang="vi">
            <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <meta name="color-scheme" content="light">
            <meta name="supported-color-schemes" content="light">
            <title>{{c.Subject}}</title>
            </head>
            <body style="margin:0;padding:0;background-color:#FFF8EC;">
            <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#FFF8EC;">{{s.Preheader}}</div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFF8EC;">
              <tr>
                <td align="center" style="padding:24px 12px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                    <tr>
                      <td align="center" style="background-color:#F5A623;padding:20px 24px;">
                        <span style="font-size:26px;font-weight:800;color:#FFFFFF;letter-spacing:0.5px;">Sổ Quỹ</span>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:28px 24px 8px 24px;color:#3B2A14;">
                        <h1 style="margin:0 0 16px 0;font-size:20px;line-height:28px;font-weight:700;color:#3B2A14;">{{c.Heading}}</h1>
                        <p style="margin:0 0 12px 0;font-size:15px;line-height:22px;color:#3B2A14;">{{greeting}}</p>
                        <p style="margin:0 0 20px 0;font-size:15px;line-height:22px;color:#3B2A14;">{{c.Intro}}</p>
                      </td>
                    </tr>
                    <tr>
                      <td align="center" style="padding:0 24px;">
                        <div style="display:inline-block;background-color:#FFF3D6;border:1px solid #F5A623;border-radius:12px;padding:16px 24px;font-family:'SFMono-Regular',Consolas,'Courier New',monospace;font-size:{{s.FontSize}}px;line-height:40px;font-weight:700;letter-spacing:{{s.LetterSpacing}}px;color:#3B2A14;">{{code}}</div>
                        <p style="margin:12px 0 0 0;font-size:13px;line-height:20px;color:#6B5A44;">{{s.Note}}</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:24px 24px 28px 24px;">
                        <p style="margin:0 0 8px 0;font-size:14px;line-height:21px;color:#3B2A14;">{{s.DoNotShare}}</p>
                        <p style="margin:0;font-size:14px;line-height:21px;color:#B4441C;font-weight:600;">{{c.Warning}}</p>
                      </td>
                    </tr>
                    <tr>
                      <td align="center" style="background-color:#FFF8EC;padding:16px 24px;border-top:1px solid #F3E6CC;">
                        <p style="margin:0;font-size:12px;line-height:18px;color:#8A7A63;">Sổ Quỹ</p>
                        <p style="margin:4px 0 0 0;font-size:12px;line-height:18px;color:#8A7A63;">Email tự động, vui lòng không trả lời.</p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
            </body>
            </html>
            """;
    }
}
