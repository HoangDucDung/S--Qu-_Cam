using Project.SoQuy.Libs.Constants.ErrorCode;
using System.Net;

namespace Project.SoQuy.Libs.Exceptions
{
    public class BusinessException : BaseHttpStatusCodeException
    {
        public BusinessException(int errorCode, string message, HttpStatusCode httpStatus = HttpStatusCode.UnprocessableContent) : base(errorCode, message)
        {
            StatusCode = httpStatus;
        }

        public override HttpStatusCode StatusCode { get; set; } = HttpStatusCode.UnprocessableContent;
    }
}
