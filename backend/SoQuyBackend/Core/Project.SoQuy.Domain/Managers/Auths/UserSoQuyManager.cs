using Microsoft.AspNetCore.Identity;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Extension;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;
using System.Text.RegularExpressions;

namespace Project.SoQuy.Domain.Managers.Auths
{
    internal sealed class UserSoQuyManager(ILazyloadProvider lazyloadProvider) : ManagerBase<UserSoQuyManager>(lazyloadProvider), IUserSoQuyManager
    {
        public async Task<string?> GetAppleSubjectAsync(UserEntity user) =>
            (await UserManager.GetLoginsAsync(user)).FirstOrDefault(x => x.LoginProvider == ProviderLogin.Apple.ToString())?.ProviderKey;

        /// <summary>Đồng hồ (UTC) — test thay được</summary>
        internal Func<DateTime> Clock { get; set; } = () => GenerateExtentions.Now;

        /// <summary>
        /// Tên người dùng: 3–30 ký tự chữ không dấu, số, dấu chấm, gạch dưới (khớp RegisterDto)
        /// </summary>
        private static readonly Regex UserNamePattern = new(@"^[A-Za-z0-9._]{3,30}$", RegexOptions.Compiled);

        /// <summary>
        /// Di động Việt Nam sau chuẩn hoá: 10 số, đầu số đang cấp — 032–039 · 052, 055, 056, 058, 059 ·
        /// 070, 076–079 · 081–089 · 090–094, 096–099 (khớp lib/format/phoneNumber.ts ở app)
        /// </summary>
        private static readonly Regex PhoneNumberPattern = new(@"^0(?:3[2-9]|5[25689]|7[06-9]|8[1-9]|9[0-46-9])\d{7}$", RegexOptions.Compiled);

        /// <summary>
        /// Ký tự trình bày được bỏ khi chuẩn hoá số điện thoại (khoảng trắng, chấm, gạch, ngoặc)
        /// </summary>
        private static readonly Regex PhoneSeparators = new(@"[\s.\-()]", RegexOptions.Compiled);

        private UserManager<UserEntity> UserManager => _lazyloadProvider.LazyGetRequiredService<UserManager<UserEntity>>();
        private IUnitOfWork UnitOfWork => _lazyloadProvider.LazyGetRequiredService<IUnitOfWork>();


        public async Task<UserEntity?> CreateDataUser(RegisterUser registerUser, CancellationToken cancellationToken = default)
        {
            if (registerUser.Email.IsNullOrEmpty()) throw new BusinessException(ErrorCode.ContentIsEmpty, $"Email: {ErrorMessage.ContentIsEmpty}");


            if (registerUser.Password.IsNullOrEmpty() && registerUser.Provider == ProviderLogin.InApp) throw new BusinessException(ErrorCode.ContentIsEmpty, $"Password: {ErrorMessage.ContentIsEmpty}");

            // Email đã đăng ký → báo đúng 1006 (trước đây rơi vào lỗi Identity "DuplicateEmail" → bị gói thành 1010 mật khẩu)
            if (await UserManager.FindByEmailAsync(registerUser.Email) is not null)
                throw new BusinessException(ErrorCode.AccountAlreadyExists, ErrorMessage.AccountAlreadyExists);

            var userName = registerUser.UserName?.Trim();
            if (userName.IsNullOrEmpty())
            {
                userName = registerUser.Email;
            }
            else
            {
                if (!UserNamePattern.IsMatch(userName))
                    throw new BusinessException(ErrorCode.InvalidUserName, ErrorMessage.InvalidUserName);
                if (await UserManager.FindByNameAsync(userName) is not null)
                    throw new BusinessException(ErrorCode.UserNameAlreadyExists, ErrorMessage.UserNameAlreadyExists);
            }

            var user = new UserEntity
            {
                Id = GenerateExtentions.NewGuid,
                Email = registerUser.Email,
                UserName = userName,
                FullName = registerUser.FullName,
                AvatarUrl = registerUser.AvatarUrl,
            };

            // Đồng ý văn bản pháp lý ngay khi tạo tài khoản — chỉ đúng phiên bản hiện hành, phiên bản lạ không lưu
            if (registerUser.AcceptedLegalVersion == LegalConstants.CurrentVersion)
            {
                user.LegalAcceptedVersion = LegalConstants.CurrentVersion;
                user.LegalAcceptedAt = Clock();
            }

            registerUser.ProviderKey = registerUser.Provider == ProviderLogin.InApp ? user.Id.ToString() : registerUser.ProviderKey;

            var userLogin = new UserLoginInfo(registerUser.Provider.ToString(), registerUser.ProviderKey, registerUser.FullName);

            // Google không có mật khẩu: CreateAsync(user, "") luôn trượt luật mật khẩu → báo nhầm 1010. Email đã được Google
            // xác minh → coi như đã xác thực, để sau khi "Đặt mật khẩu" đăng nhập được cả bằng email.
            IdentityResult res;
            if (registerUser.Provider == ProviderLogin.InApp)
            {
                res = await UserManager.CreateAsync(user, registerUser.Password);
            }
            else
            {
                user.EmailConfirmed = true;
                res = await UserManager.CreateAsync(user);
            }

            if (res.Errors.HasValue())
            {
                // Hai yêu cầu đăng ký cùng lúc có thể lọt qua bước kiểm tra trên → đọc mã lỗi Identity, không coi mọi lỗi là mật khẩu
                var codes = res.Errors.Select(e => e.Code).ToHashSet();
                if (codes.Contains(nameof(IdentityErrorDescriber.DuplicateEmail)))
                    throw new BusinessException(ErrorCode.AccountAlreadyExists, ErrorMessage.AccountAlreadyExists);
                if (codes.Contains(nameof(IdentityErrorDescriber.DuplicateUserName)))
                    throw new BusinessException(ErrorCode.UserNameAlreadyExists, ErrorMessage.UserNameAlreadyExists);
                throw new AuthException(ErrorCode.InvalidPassword, $"Create user failer: {string.Join(", ", res.Errors.Select(e => e.Description))}");
            }

            await UserManager.AddLoginAsync(user, userLogin);

            // Gán role mặc định là Customer
            await UserManager.AddToRoleAsync(user, RoleConstants.Customer);

            await UnitOfWork.CommitAsync(cancellationToken);

            return user;
        }

        public async Task<UserEntity?> FindByEmailOrUserNameAsync(string identifier)
        {
            if (identifier.IsNullOrEmpty()) throw new BusinessException(ErrorCode.ContentIsEmpty, $"Find user with email/username is null");
            var value = identifier.Trim();
            return value.Contains('@')
                ? await UserManager.FindByEmailAsync(value)
                : await UserManager.FindByNameAsync(value);
        }

        public async Task<UserEntity?> FindByEmailAsync(string email)
        {
            if (email.IsNullOrEmpty()) throw new BusinessException(ErrorCode.ContentIsEmpty, $"Find user with email is null");
            var user = await UserManager.FindByEmailAsync(email);

            return user;
        }

        public Task<bool> HasPasswordAsync(UserEntity user) => UserManager.HasPasswordAsync(user);

        public Task<bool> CheckPasswordAsync(UserEntity user, string password) => UserManager.CheckPasswordAsync(user, password);

        public async Task<IReadOnlyList<string>> ResetPasswordAsync(UserEntity user, string newPassword)
        {
            user.EmailConfirmed = true;
            var token = await UserManager.GeneratePasswordResetTokenAsync(user);
            var res = await UserManager.ResetPasswordAsync(user, token, newPassword);
            return res.Succeeded ? [] : res.Errors.Select(e => e.Description).ToList();
        }

        public async Task<IReadOnlyList<string>> SetPasswordAsync(UserEntity user, string? currentPassword, string newPassword)
        {
            var res = currentPassword is null
                ? await UserManager.AddPasswordAsync(user, newPassword)
                : await UserManager.ChangePasswordAsync(user, currentPassword, newPassword);
            return res.Succeeded ? [] : res.Errors.Select(e => e.Description).ToList();
        }

        public async Task UpdateProfileAsync(UserEntity user, string fullName, string? phoneNumber, CancellationToken cancellationToken = default)
        {
            var name = fullName?.Trim();
            if (name.IsNullOrEmpty()) throw new BusinessException(ErrorCode.ContentIsEmpty, $"FullName: {ErrorMessage.ContentIsEmpty}");

            var phone = NormalizePhoneNumber(phoneNumber);
            if (phone is not null && phone != user.PhoneNumber
                && UserManager.Users.Any(u => u.PhoneNumber == phone && u.Id != user.Id))
                throw new BusinessException(ErrorCode.PhoneNumberAlreadyExists, ErrorMessage.PhoneNumberAlreadyExists);

            // Đổi số → phải xác minh lại (khi có luồng OTP qua số điện thoại)
            if (phone != user.PhoneNumber) user.PhoneNumberConfirmed = false;
            user.FullName = name!;
            user.PhoneNumber = phone;
            user.UpdatedAt = GenerateExtentions.Now;

            var res = await UserManager.UpdateAsync(user);
            if (!res.Succeeded)
                throw new BusinessException(ErrorCode.ContentIsEmpty, string.Join(", ", res.Errors.Select(e => e.Description)));
        }

        public async Task SetAvatarAsync(UserEntity user, string storedFileName, string avatarUrl, CancellationToken cancellationToken = default)
        {
            user.AvatarStoredFileName = storedFileName;
            user.AvatarUrl = avatarUrl;
            user.UpdatedAt = GenerateExtentions.Now;

            var res = await UserManager.UpdateAsync(user);
            if (!res.Succeeded)
                throw new BusinessException(ErrorCode.ContentIsEmpty, string.Join(", ", res.Errors.Select(e => e.Description)));
        }

        public async Task AcceptLegalAsync(UserEntity user, string version, CancellationToken cancellationToken = default)
        {
            user.LegalAcceptedVersion = version;
            user.LegalAcceptedAt = Clock();
            user.UpdatedAt = user.LegalAcceptedAt;

            var res = await UserManager.UpdateAsync(user);
            if (!res.Succeeded)
                throw new BusinessException(ErrorCode.ContentIsEmpty, string.Join(", ", res.Errors.Select(e => e.Description)));
        }

        /// <summary>
        /// Chuẩn hoá số di động Việt Nam: bỏ khoảng trắng / chấm / gạch, "+84" / "84" → "0".
        /// Rỗng → null (xoá số). Sai định dạng → <see cref="BusinessException"/>.
        /// </summary>
        internal static string? NormalizePhoneNumber(string? phoneNumber)
        {
            if (phoneNumber.IsNullOrEmpty() || phoneNumber!.Trim().Length == 0) return null;
            var digits = PhoneSeparators.Replace(phoneNumber, string.Empty);
            if (digits.StartsWith("+84")) digits = "0" + digits[3..];
            else if (digits.StartsWith("84") && digits.Length == 11) digits = "0" + digits[2..];
            if (!PhoneNumberPattern.IsMatch(digits))
                throw new BusinessException(ErrorCode.InvalidPhoneNumber, ErrorMessage.InvalidPhoneNumber);
            return digits;
        }

        public async Task<UserEntity?> FindByIdAsync(Guid userId)
        {
            if (userId == Guid.Empty) throw new BusinessException(ErrorCode.ContentIsEmpty, $"Find user with UserId is null");
            var user = await UserManager.FindByIdAsync(userId.ToString());

            return user;
        }
    }
}
