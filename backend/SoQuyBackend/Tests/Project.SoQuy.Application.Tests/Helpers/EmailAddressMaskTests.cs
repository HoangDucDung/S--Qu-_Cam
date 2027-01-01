using Project.SoQuy.Libs.Helpers;

namespace Project.SoQuy.Application.Tests.Helpers
{
    /// <summary>
    /// Che địa chỉ email khi ghi log
    /// </summary>
    public class EmailAddressMaskTests
    {
        [Theory]
        [InlineData("nguyenvana@gmail.com", "n*********@gmail.com")]
        [InlineData("ab@x.vn", "a*@x.vn")]
        [InlineData("a@x.vn", "*@x.vn")]
        [InlineData("khongcoacong", "***")]
        [InlineData("@x.vn", "***")]
        [InlineData("", "***")]
        [InlineData(null, "***")]
        public void Mask_CheDungPhanTruocAcong(string? input, string expected)
        {
            Assert.Equal(expected, EmailAddressMask.Mask(input));
        }
    }
}
