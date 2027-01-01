using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Libs.Emails;

namespace Project.SoQuy.Domain.Share.Constants.Auths
{
    /// <summary>
    /// Nội dung chữ của từng loại email mã xác thực. Khung HTML / chữ thuần dùng chung ở
    /// <see cref="EmailLayout"/>. Thêm loại email mới: thêm giá trị <see cref="AuthEmailKind"/> + một nhánh ở <see cref="Of"/>.
    /// </summary>
    public static class AuthEmailConstants
    {
        private const string IgnoreWarning = "Nếu không phải bạn yêu cầu, hãy bỏ qua email này.";

        /// <summary>
        /// Email gửi mật khẩu mới sau khi xác nhận đúng mã quên mật khẩu — dựng bằng
        /// <see cref="EmailLayout.RenderTemporaryPassword"/>
        /// </summary>
        public static readonly EmailTemplateContent TemporaryPassword = new(
            "Mật khẩu mới Sổ Quỹ",
            "Mật khẩu mới của bạn",
            "Bạn vừa đặt lại mật khẩu SoQuy. Dùng mật khẩu dưới đây để đăng nhập (các thiết bị khác đã được đăng xuất).",
            "Nếu không phải bạn yêu cầu, hãy đăng nhập và đổi mật khẩu ngay.");

        /// <summary>Loại email mật khẩu mới (trường <c>Category</c> của EmailMessage — dùng khi ghi log)</summary>
        public const string TemporaryPasswordCategory = "TemporaryPassword";

        /// <summary>Lời khuyên đổi lại mật khẩu — hiện ngay dưới mật khẩu mới</summary>
        public const string TemporaryPasswordAdvice =
            "Để bảo mật, sau khi đăng nhập hãy vào Hồ sơ → Đổi mật khẩu để đặt lại mật khẩu của riêng bạn.";

        /// <summary>Nội dung của <paramref name="kind"/></summary>
        public static EmailTemplateContent Of(AuthEmailKind kind) => kind switch
        {
            AuthEmailKind.VerifyEmail => new(
                "Xác thực email Sổ Quỹ",
                "Xác thực email của bạn",
                "Cảm ơn bạn đã đăng ký Sổ Quỹ! Nhập mã dưới đây trong ứng dụng để xác thực email và bắt đầu ghi sổ.",
                "Nếu không phải bạn đăng ký, hãy bỏ qua email này."),
            AuthEmailKind.ResendVerification => new(
                "Mã xác thực mới Sổ Quỹ",
                "Mã xác thực mới",
                "Bạn vừa yêu cầu gửi lại mã xác thực email. Nhập mã mới dưới đây trong ứng dụng Sổ Quỹ (mã cũ không còn dùng được).",
                IgnoreWarning),
            AuthEmailKind.LoginTwoFactor => new(
                "Mã đăng nhập Sổ Quỹ",
                "Mã đăng nhập của bạn",
                "Tài khoản của bạn đang bật xác thực 2 lớp. Nhập mã dưới đây trong ứng dụng Sổ Quỹ để hoàn tất đăng nhập.",
                "Nếu không phải bạn đang đăng nhập, hãy đổi mật khẩu ngay."),
            AuthEmailKind.EnableTwoFactor => new(
                "Kích hoạt xác thực 2 lớp Sổ Quỹ",
                "Kích hoạt xác thực 2 lớp",
                "Bạn vừa yêu cầu bật xác thực 2 lớp. Nhập mã dưới đây trong ứng dụng Sổ Quỹ để xác nhận.",
                "Nếu không phải bạn yêu cầu, hãy đổi mật khẩu ngay."),
            AuthEmailKind.ResetPasswordCode => new(
                "Mã đặt lại mật khẩu Sổ Quỹ",
                "Đặt lại mật khẩu",
                "Bạn vừa yêu cầu đặt lại mật khẩu SoQuy. Nhập mã dưới đây trong ứng dụng; sau khi xác nhận, chúng tôi sẽ gửi mật khẩu mới tới email này.",
                "Nếu không phải bạn yêu cầu, hãy bỏ qua email này — mật khẩu của bạn chưa bị thay đổi."),
            _ => throw new ArgumentOutOfRangeException(nameof(kind), kind, null),
        };
    }
}
