namespace Project.SoQuy.Application.Contract.DTOs.Business
{
    public class UserInfoDto
    {
        public Guid UserId { get; set; }

        public string UserName { get; set; } = string.Empty;

        public string? Email { get; set; }

        /// <summary>
        /// Họ và tên đầy đủ
        /// </summary>
        public string FullName { get; set; } = string.Empty;


        /// <summary>
        /// Đường dẫn ảnh đại diện
        /// </summary>
        public string? AvatarUrl { get; set; }

        /// <summary>
        /// Số điện thoại (dạng 0xxxxxxxxx) — null khi chưa cập nhật
        /// </summary>
        public string? PhoneNumber { get; set; }

        /// <summary>
        /// Tài khoản đã có mật khẩu chưa (Google chưa đặt → false) — app dùng cho màn Đổi mật khẩu
        /// </summary>
        public bool HasPassword { get; set; }

        /// <summary>
        /// Phiên bản văn bản pháp lý hiện hành — app so với <see cref="LegalAcceptedVersion"/> để biết có cần hỏi đồng ý
        /// </summary>
        public string LegalVersion { get; set; } = string.Empty;

        /// <summary>
        /// Phiên bản người dùng đã đồng ý gần nhất; null = chưa đồng ý → app hiện màn đồng ý
        /// </summary>
        public string? LegalAcceptedVersion { get; set; }
    }
}
