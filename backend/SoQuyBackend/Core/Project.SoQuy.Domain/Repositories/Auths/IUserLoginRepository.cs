using Microsoft.AspNetCore.Identity;
using Project.SoQuy.Domain.Repositories.Base;
namespace Project.SoQuy.Domain.Repositories.Auths
{
    /// <summary>
    /// Bảng đăng nhập ngoài của Identity (liên kết tài khoản Google ↔ người dùng) — chỉ dùng các thao tác CRUD chung
    /// </summary>
    public interface IUserLoginRepository : IRepositoryBase<IdentityUserLogin<Guid>>
    {
    }
}
