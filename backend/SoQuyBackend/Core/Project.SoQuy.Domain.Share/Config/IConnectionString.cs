namespace Project.SoQuy.Domain.Share.Config
{
    /// <summary>
    /// Chuỗi kết nối cơ sở dữ liệu (Config/connection.json, khoá <c>ConnectionString</c>)
    /// </summary>
    public interface IConnectionString
    {
        /// <summary>Chuỗi kết nối MySQL dùng cho SoQuyDbContext</summary>
        public string MySql { get; set; }
    }
}
