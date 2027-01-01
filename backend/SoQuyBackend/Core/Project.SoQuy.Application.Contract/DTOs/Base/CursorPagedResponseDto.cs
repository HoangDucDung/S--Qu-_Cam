namespace Project.SoQuy.Application.Contract.DTOs.Base
{
    /// <summary>
    /// DTO chứa danh sách kết quả phân trang bằng Cursor
    /// </summary>
    /// <typeparam name="T">Loại dữ liệu của mỗi item trong danh sách</typeparam>
    public class CursorPagedResponseDto<T>
    {
        /// <summary>
        /// Danh sách các bản ghi
        /// </summary>
        public List<T> Items { get; set; } = [];

        /// <summary>
        /// Giá trị cursor cho trang tiếp theo (null nếu đã hết dữ liệu)
        /// </summary>
        public int? NextCursor { get; set; }
    }
}
