using System.Collections.Specialized;
using System.Net;
using System.Text;
using System.Text.Json;
using System.Web;

namespace Project.SoQuy.Application.Tests.TestSupport
{
    /// <summary>
    /// Máy chủ OAuth giả: ghi lại form nhận được, trả lần lượt các phản hồi đã xếp
    /// </summary>
    internal sealed class FakeHttpHandler : HttpMessageHandler
    {
        private readonly Queue<Func<HttpResponseMessage>> _responses = new();

        public List<(string Url, NameValueCollection Form)> Calls { get; } = [];

        public FakeHttpHandler Reply(HttpStatusCode status, object? body = null) => Reply(status, body is null ? "" : JsonSerializer.Serialize(body));

        public FakeHttpHandler Reply(HttpStatusCode status, string body)
        {
            _responses.Enqueue(() => new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") });
            return this;
        }

        public FakeHttpHandler Throw(Exception exception)
        {
            _responses.Enqueue(() => throw exception);
            return this;
        }

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Calls.Add((request.RequestUri!.AbsoluteUri, HttpUtility.ParseQueryString(await request.Content!.ReadAsStringAsync(cancellationToken))));
            return _responses.Dequeue()();
        }
    }
}
