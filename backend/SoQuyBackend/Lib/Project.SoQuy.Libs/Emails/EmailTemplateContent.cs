namespace Project.SoQuy.Libs.Emails
{
    /// <summary>
    /// Phần chữ riêng của một loại email mã xác thực — chèn vào khung chung <see cref="EmailLayout"/>
    /// </summary>
    /// <param name="Subject">Tiêu đề email</param>
    /// <param name="Heading">Tiêu đề lớn trong thân email</param>
    /// <param name="Intro">Câu dẫn: vì sao người dùng nhận email này</param>
    /// <param name="Warning">Câu cảnh báo cuối (bỏ qua / đổi mật khẩu)</param>
    public sealed record EmailTemplateContent(string Subject, string Heading, string Intro, string Warning);
}
