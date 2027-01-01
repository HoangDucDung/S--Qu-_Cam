namespace Project.SoQuy.Application.Tests.TestSupport
{
    /// <summary>
    /// Nội dung tệp giả có chữ ký (magic number) đúng/sai để kiểm tra nhận diện định dạng
    /// </summary>
    internal static class ImageBytes
    {
        public static byte[] Png => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D, 0x49, 0x48];

        public static byte[] Jpeg => [0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46, 0x49, 0x46, 0x00, 0x01];

        public static byte[] Webp => [.. "RIFF"u8, 0x24, 0x00, 0x00, 0x00, .. "WEBP"u8, .. "VP8 "u8];

        /// <summary>
        /// Văn bản thuần đổi đuôi thành .jpg — phải bị từ chối
        /// </summary>
        public static byte[] FakeJpg => "this is not an image"u8.ToArray();
    }
}
