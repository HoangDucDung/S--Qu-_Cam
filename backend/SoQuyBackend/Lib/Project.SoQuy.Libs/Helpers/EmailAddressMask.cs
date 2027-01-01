namespace Project.SoQuy.Libs.Helpers
{
    /// <summary>
    /// Che địa chỉ email trước khi ghi log: giữ ký tự đầu và tên miền, VD <c>n*********@gmail.com</c>
    /// </summary>
    public static class EmailAddressMask
    {
        private const string Unknown = "***";

        /// <summary>Che phần trước <c>@</c>; không phải địa chỉ hợp lệ → <c>***</c></summary>
        public static string Mask(string? email)
        {
            if (string.IsNullOrWhiteSpace(email)) return Unknown;

            var at = email.IndexOf('@');
            if (at <= 0) return Unknown;

            var local = email[..at];
            var domain = email[at..];
            return local.Length == 1
                ? "*" + domain
                : local[0] + new string('*', local.Length - 1) + domain;
        }
    }
}
