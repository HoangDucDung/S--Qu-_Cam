using Project.SoQuy.Domain.Share.Enums.Auths;

namespace Project.SoQuy.Domain.Models.Auths
{
    public class RegisterUser
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;

        /// <summary>
        /// Tên người dùng (đăng nhập thay cho email). Trống → dùng email làm tên người dùng
        /// </summary>
        public string? UserName { get; set; }
        public string ProviderKey { get; set; } = string.Empty;
        public string AvatarUrl { get; set; } = string.Empty;
        public ProviderLogin Provider { get; set; } = ProviderLogin.InApp;

        /// <summary>
        /// Phiên bản văn bản pháp lý người dùng đồng ý khi tạo tài khoản — chỉ lưu khi đúng phiên bản hiện hành
        /// </summary>
        public string? AcceptedLegalVersion { get; set; }
    }
}
