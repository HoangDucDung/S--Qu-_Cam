namespace Project.SoQuy.Domain.Models.Commons
{
    public class UserContext
    {
        /// <summary>
        /// Id
        /// </summary>
        public Guid UserId { get; set; }

        /// <summary>
        /// Email
        /// </summary>
        public string Email { get; set; } = string.Empty;

        /// <summary>
        /// Họ tên
        /// </summary>
        public string FullName { get; set; } = string.Empty;

        /// <summary>
        /// role của người dùng
        /// </summary>
        public string Role { get; set; } = string.Empty;
    }
}
