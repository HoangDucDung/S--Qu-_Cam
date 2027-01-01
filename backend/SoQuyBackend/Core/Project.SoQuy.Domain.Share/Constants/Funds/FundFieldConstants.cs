using Project.SoQuy.Domain.Share.Constants.Auths;

namespace Project.SoQuy.Domain.Share.Constants.Funds
{
    /// <summary>
    /// Giới hạn các trường của quỹ — dùng chung cho attribute DTO, độ dài cột và app (mobile/constants/fieldLimits.ts)
    /// </summary>
    public static class FundFieldConstants
    {
        /// <summary>Tên quỹ, đo sau khi bỏ dấu cách hai đầu</summary>
        public const int NameMaxLength = 60;

        /// <summary>Tên loại tự đặt của quỹ loại Khác</summary>
        public const int CustomTypeNameMaxLength = 30;

        /// <summary>Mô tả quỹ</summary>
        public const int DescriptionMaxLength = 300;

        /// <summary>Tên thành viên lưu trong quỹ — bằng giới hạn họ tên của tài khoản</summary>
        public const int MemberDisplayNameMaxLength = UserFieldConstants.FullNameMaxLength;
    }
}
