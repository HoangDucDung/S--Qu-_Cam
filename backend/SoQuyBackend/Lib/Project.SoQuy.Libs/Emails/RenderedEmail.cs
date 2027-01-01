namespace Project.SoQuy.Libs.Emails
{
    /// <summary>
    /// Email đã dựng xong từ <see cref="EmailLayout"/>: tiêu đề + bản HTML + bản chữ thuần tương đương
    /// </summary>
    public sealed record RenderedEmail(string Subject, string HtmlBody, string TextBody);
}
