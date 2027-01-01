namespace Project.SoQuy.Application.Contract.DTOs.Funds
{
    /// <summary>
    /// Kết quả tạo quỹ, để controller chọn 201 hay 200
    /// </summary>
    public class CreateFundResultDto
    {
        /// <summary>
        /// Quỹ vừa tạo, hoặc quỹ mà lần gửi trước với cùng mã yêu cầu đã tạo
        /// </summary>
        public FundDetailDto Fund { get; set; } = new();

        /// <summary>
        /// true = vừa tạo; false = đã có từ lần gửi trước, không ghi đè
        /// </summary>
        public bool Created { get; set; }
    }
}
