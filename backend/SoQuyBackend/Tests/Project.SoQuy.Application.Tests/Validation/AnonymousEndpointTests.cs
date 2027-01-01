using System.Reflection;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using SoQuy.Controller.Auth.Controllers;
using SoQuy.Controller.Business.Controllers;

namespace Project.SoQuy.Application.Tests.Validation
{
    /// <summary>
    /// Mọi endpoint đòi đăng nhập, trừ danh sách dưới đây. Thêm endpoint công khai phải sửa danh sách này — để việc mở ẩn danh luôn
    /// là chủ ý, kể cả với các endpoint quỹ viết sau.
    /// </summary>
    public class AnonymousEndpointTests
    {
        private static readonly string[] Allowed =
        [
            "AuthController.AppleCallback",
            "AuthController.LoginApple",
            "AuthController.LoginGoogle",
            "AuthController.Logout",
            "AuthController.RefreshToken",
            "AuthController.RegisterApple",
            "AuthController.RegisterGoogle",
            "LegalController.GetAsync",
        ];

        private static List<Type> Controllers() =>
            new[] { typeof(AuthController).Assembly, typeof(UserController).Assembly }
                .SelectMany(a => a.GetTypes())
                .Where(t => !t.IsAbstract && typeof(ControllerBase).IsAssignableFrom(t))
                .ToList();

        [Fact]
        public void ChiCacActionTrongDanhSach_DuocAnDanh()
        {
            var anonymous = Controllers()
                .SelectMany(t => t.GetMethods(BindingFlags.Instance | BindingFlags.Public | BindingFlags.DeclaredOnly))
                .Where(m => m.GetCustomAttribute<AllowAnonymousAttribute>() is not null)
                .Select(m => $"{m.DeclaringType!.Name}.{m.Name}")
                .Order(StringComparer.Ordinal);

            Assert.Equal(Allowed, anonymous);
        }

        [Fact]
        public void KhongController_NaoMoAnDanhCaClass_VaDeuDoiDangNhap()
        {
            Assert.All(Controllers(), t =>
            {
                Assert.Null(t.GetCustomAttribute<AllowAnonymousAttribute>(inherit: true));
                Assert.NotNull(t.GetCustomAttribute<AuthorizeAttribute>(inherit: true));
            });
        }
    }
}
