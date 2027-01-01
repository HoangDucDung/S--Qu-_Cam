using Microsoft.AspNetCore.Identity;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Models.Auths;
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
        /// Di động Việt Nam sau chuẩn hoá: 10 số, đầu số đang cấp — 032–039 · 052, 055, 056, 058, 059 ·
        /// 070, 076–079 · 081–089 · 090–094, 096–099 (khớp lib/format/phoneNumber.ts ở app)
        /// </summary>
        private static readonly Regex PhoneNumberPattern = new(@"^0(?:3[2-9]|5[25689]|7[06-9]|8[1-9]|9[0-46-9])\d{7}$", RegexOptions.Compiled);

        /// <summary>
        /// Ký tự trình bày được bỏ khi chuẩn hoá số điện thoại (khoảng trắng, chấm, gạch, ngoặc)
        /// </summary>
        private static readonly Regex PhoneSeparators = new(@"[\s.\-()]", RegexOptions.Compiled);

        private UserManager<UserEntity> UserManager => _lazyloadProvider.LazyGetRequiredService<UserManager<UserEntity>>();

        public async Task<UserEntity?> FindOrLinkAsync(ExternalIdentity identity)
        {
            var provider = identity.Provider.ToString();
            var linked = await UserManager.FindByLoginAsync(provider, identity.Subject);
            if (linked is not null) return linked;

            // Chỉ nối vào tài khoản đã xác thực email: tài khoản tạo sẵn bằng email của người khác không được hưởng đăng nhập của họ
            var owner = await FindEmailOwnerAsync(identity.VerifiedEmail);
            if (owner is not { EmailConfirmed: true }) return null;

            // Đã có Google / Apple khác → địa chỉ email này có thể đã được cấp lại cho người khác, không nối
            if ((await UserManager.GetLoginsAsync(owner)).Any(x => x.LoginProvider == provider)) return null;

            EnsureSucceeded(await UserManager.AddLoginAsync(owner, new UserLoginInfo(provider, identity.Subject, provider)));
            return owner;
        }

        public async Task<UserEntity> CreateFromExternalAsync(ExternalIdentity identity, string fullName)
        {
            var name = fullName.Trim();
            if (name.Length == 0) throw new BusinessException(ErrorCode.ContentIsEmpty, $"FullName: {ErrorMessage.ContentIsEmpty}");

            var email = await ClaimEmailAsync(identity.VerifiedEmail);
            var now = Clock();
            var id = GenerateExtentions.NewGuid;
            var user = new UserEntity
            {
                Id = id,
                // Identity bắt buộc có tên đăng nhập duy nhất; không hiển thị và không lấy từ email
                UserName = id.ToString("N"),
                FullName = name,
                Email = email,
                EmailConfirmed = email is not null,
                CreatedAt = now,
                LegalAcceptedVersion = LegalConstants.CurrentVersion,
                LegalAcceptedAt = now,
            };

            var provider = identity.Provider.ToString();
            EnsureSucceeded(await UserManager.CreateAsync(user));
            EnsureSucceeded(await UserManager.AddLoginAsync(user, new UserLoginInfo(provider, identity.Subject, provider)));
            EnsureSucceeded(await UserManager.AddToRoleAsync(user, RoleConstants.Customer));
            return user;
        }

        /// <summary>
        /// Email dùng được cho tài khoản mới, hoặc <c>null</c> khi đã thuộc tài khoản khác. Đang nằm ở tài khoản mật khẩu cũ CHƯA
        /// xác thực → gỡ khỏi đó, vì nhà cung cấp vừa xác minh chủ thật của email.
        /// </summary>
        private async Task<string?> ClaimEmailAsync(string? verifiedEmail)
        {
            if (verifiedEmail.IsNullOrEmpty()) return null;
            var owner = await UserManager.FindByEmailAsync(verifiedEmail!);
            if (owner is null) return verifiedEmail;
            if (owner.EmailConfirmed || !IsSameEmail(owner, verifiedEmail!)) return null;

            EnsureSucceeded(await UserManager.SetEmailAsync(owner, null));
            return verifiedEmail;
        }

        private async Task<UserEntity?> FindEmailOwnerAsync(string? verifiedEmail)
        {
            if (verifiedEmail.IsNullOrEmpty()) return null;
            var owner = await UserManager.FindByEmailAsync(verifiedEmail!);
            return owner is not null && IsSameEmail(owner, verifiedEmail!) ? owner : null;
        }

        /// <summary>MySQL so chuỗi không phân biệt dấu (<c>á</c> = <c>a</c>) → so lại để không nhận nhầm email của người khác</summary>
        private static bool IsSameEmail(UserEntity owner, string email) => string.Equals(owner.Email, email, StringComparison.OrdinalIgnoreCase);

        private static void EnsureSucceeded(IdentityResult result)
        {
            if (!result.Succeeded)
                throw new BusinessException(ErrorCode.RegistrationFailed, $"{ErrorMessage.RegistrationFailed} ({string.Join(", ", result.Errors.Select(e => e.Code))})");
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
