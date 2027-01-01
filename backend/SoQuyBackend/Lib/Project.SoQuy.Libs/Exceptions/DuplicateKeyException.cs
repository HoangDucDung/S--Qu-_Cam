namespace Project.SoQuy.Libs.Exceptions
{
    /// <summary>
    /// Ghi dữ liệu trùng khoá duy nhất (MySQL 1062) — ném từ <c>SoQuyDbContext.SaveChangesAsync</c> để tầng trên xử lý hai yêu
    /// cầu chạy cùng lúc mà không phải tham chiếu EF Core. Không phải lỗi HTTP: không ai bắt thì là 500 như lỗi DB khác.
    /// </summary>
    public class DuplicateKeyException : Exception
    {
        public DuplicateKeyException(string message, Exception? innerException = null) : base(message, innerException)
        {
        }
    }
}
