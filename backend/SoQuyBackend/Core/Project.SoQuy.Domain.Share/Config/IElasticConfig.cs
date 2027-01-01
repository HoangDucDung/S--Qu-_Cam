namespace Project.SoQuy.Domain.Share.Config
{
    /// <summary>
    /// Cấu hình kết nối Elasticsearch
    /// </summary>
    public interface IElasticConfig
    {
        /// <summary>
        /// Đường dẫn
        /// </summary>
        public string Url { get; set; }

        /// <summary>
        /// Tên đăng nhập
        /// </summary>
        public string UserName { get; set; }

        /// <summary>
        /// Mật khẩu
        /// </summary>
        public string Password { get; set; }
    }
}
