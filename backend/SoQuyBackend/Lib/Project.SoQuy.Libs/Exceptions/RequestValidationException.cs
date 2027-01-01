using System.Net;

namespace Project.SoQuy.Libs.Exceptions
{
    /// <summary>
    /// Dữ liệu đầu vào sai attribute của DTO (HTTP 400). Dùng khi DTO được đọc tay ngoài model binding
    /// (VD <c>payload</c> JSON trong form đăng tin); DTO bind tự động thì framework trả 400 qua
    /// <c>InvalidModelStateResponseFactory</c> với cùng dạng <c>{ errorcode, message }</c>.
    /// </summary>
    public class RequestValidationException(int errorCode, string message) : BaseHttpStatusCodeException(errorCode, message)
    {
        public override HttpStatusCode StatusCode { get; set; } = HttpStatusCode.BadRequest;
    }
}
