using System.Net;
using System.Text.Json;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Contract.Services.Auths;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Integrations.Apple;
using Project.SoQuy.Domain.Integrations.Google;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Models.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Extension;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Services.Auths
{
    /// <summary>
    /// Service đăng nhập Google / Apple, tạo tài khoản, refresh token và logout.
    /// Orchestrate: gọi Manager → Repository → CommitAsync → map DTO.
    /// </summary>
    internal sealed class AuthService(ILazyloadProvider lazyloadProvider) : SoQuyServiceBase<AuthService>(lazyloadProvider), IAuthService
    {
        private IGoogleService GoogleService => _lazyloadProvider.LazyGetRequiredService<IGoogleService>();
        private IAppleService AppleService => _lazyloadProvider.LazyGetRequiredService<IAppleService>();
        private IAppleConfig AppleConfig => _lazyloadProvider.LazyGetRequiredService<IAppleConfig>();
        private IAuthManager AuthManager => _lazyloadProvider.LazyGetRequiredService<IAuthManager>();
        private IUserSoQuyManager UserSoQuyManager => _lazyloadProvider.LazyGetRequiredService<IUserSoQuyManager>();
        private IRefreshTokenManager RefreshTokenManager => _lazyloadProvider.LazyGetRequiredService<IRefreshTokenManager>();
        private IUnitOfWork UnitOfWork => _lazyloadProvider.LazyGetRequiredService<IUnitOfWork>();

        public async Task<AuthResponseDto> LoginGoogleAsync(LoginGoogleDto dto, CancellationToken cancellationToken = default) =>
            await LoginAsync(await ReadGoogleIdentityAsync(dto, cancellationToken), cancellationToken);

        public async Task<AuthResponseDto> LoginAppleAsync(LoginAppleDto dto, CancellationToken cancellationToken = default) =>
            await LoginAsync(await ReadAppleIdentityAsync(dto, cancellationToken), cancellationToken);

        public async Task<AuthResponseDto> RegisterGoogleAsync(RegisterGoogleDto dto, CancellationToken cancellationToken = default) =>
            await RegisterAsync(await ReadGoogleIdentityAsync(dto, cancellationToken), dto.FullName, dto.AcceptedLegalVersion, cancellationToken);

        public async Task<AuthResponseDto> RegisterAppleAsync(RegisterAppleDto dto, CancellationToken cancellationToken = default) =>
            await RegisterAsync(await ReadAppleIdentityAsync(dto, cancellationToken), dto.FullName, dto.AcceptedLegalVersion, cancellationToken);

        public string BuildAppleAppRedirect(AppleCallbackDto dto)
        {
            var values = new List<KeyValuePair<string, string>>();
            // state quá dài không phải do app tạo → bỏ, app sẽ thấy không khớp và từ chối
            if (dto.State.HasValue() && dto.State!.Length <= UserFieldConstants.AppleStateMaxLength)
                values.Add(new("state", dto.State));

            if (dto.Error.HasValue())
            {
                values.Add(new("error", dto.Error == "user_cancelled_authorize" ? "canceled" : "failed"));
            }
            else if (dto.IdToken.IsNullOrEmpty() || dto.IdToken!.Length > UserFieldConstants.AppleIdentityTokenMaxLength)
            {
                values.Add(new("error", "failed"));
            }
            else
            {
                values.Add(new("id_token", dto.IdToken));
                var name = ReadAppleUserName(dto.User);
                if (name.HasValue()) values.Add(new("name", name));
            }

            return $"{AppleConfig.AppReturnUrl}#{string.Join('&', values.Select(x => $"{x.Key}={Uri.EscapeDataString(x.Value)}"))}";
        }

        public async Task<AuthResponseDto> RefreshTokenAsync(RefreshTokenRequestDto dto, CancellationToken cancellationToken = default)
        {
            var old = await RefreshTokenManager.ConsumeAsync(dto.RefreshToken, dto.AccessToken, cancellationToken);

            var user = await UserSoQuyManager.FindByIdAsync(old.UserId)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            return await IssueTokenAsync(user, old.SessionId, dto.DeviceName, old, cancellationToken);
        }

        public Task LogoutAsync(RefreshTokenRequestDto dto, CancellationToken cancellationToken = default) =>
            RefreshTokenManager.RevokeSessionAsync(dto.RefreshToken, cancellationToken);

        private async Task<ExternalIdentity> ReadGoogleIdentityAsync(LoginGoogleDto dto, CancellationToken cancellationToken)
        {
            var info = await GoogleService.ValidateIdTokenAsync(dto.Token, cancellationToken)
                ?? throw new AuthException(ErrorCode.InvalidToken, ErrorMessage.InvalidToken);
            return ToIdentity(ProviderLogin.Google, info.Sub, info.Email, info.EmailVerified, info.Name);
        }

        private async Task<ExternalIdentity> ReadAppleIdentityAsync(LoginAppleDto dto, CancellationToken cancellationToken)
        {
            var info = await AppleService.ValidateIdentityTokenAsync(dto.IdentityToken, dto.Nonce, cancellationToken)
                ?? throw new AuthException(ErrorCode.InvalidToken, ErrorMessage.InvalidToken);
            // Apple không ghi tên trong token; app giữ tên nhận được ở lần đầu
            return ToIdentity(ProviderLogin.Apple, info.Sub, info.Email, info.EmailVerified, name: null);
        }

        /// <summary>Email chưa xác minh hoặc dài hơn cột DB bị bỏ tại đây, để không luồng nào phía sau dùng nhầm</summary>
        private static ExternalIdentity ToIdentity(ProviderLogin provider, string subject, string? email, bool emailVerified, string? name) => new()
        {
            Provider = provider,
            Subject = subject,
            VerifiedEmail = emailVerified && email.HasValue() && email!.Length <= UserFieldConstants.EmailMaxLength ? email : null,
            Name = LimitName(name),
        };

        private async Task<AuthResponseDto> LoginAsync(ExternalIdentity identity, CancellationToken cancellationToken)
        {
            var user = await FindAccountAsync(identity);
            return user is null
                ? Mapper.Map<AuthResponseDto>(identity)
                : await IssueTokenAsync(user, Guid.NewGuid(), deviceName: null, replaced: null, cancellationToken);
        }

        private async Task<AuthResponseDto> RegisterAsync(ExternalIdentity identity, string fullName, string acceptedLegalVersion, CancellationToken cancellationToken)
        {
            var user = await FindAccountAsync(identity);
            if (user is null)
            {
                if (acceptedLegalVersion != LegalConstants.CurrentVersion)
                    throw new BusinessException(ErrorCode.LegalVersionOutdated, ErrorMessage.LegalVersionOutdated, HttpStatusCode.Conflict);
                user = await CreateAccountAsync(identity, fullName, cancellationToken);
            }
            return await IssueTokenAsync(user, Guid.NewGuid(), deviceName: null, replaced: null, cancellationToken);
        }

        /// <summary>Tìm tài khoản; yêu cầu khác vừa nối cùng danh tính → tìm lại một lần là thấy</summary>
        private async Task<UserEntity?> FindAccountAsync(ExternalIdentity identity)
        {
            try
            {
                return await UserSoQuyManager.FindOrLinkAsync(identity);
            }
            catch (DuplicateKeyException)
            {
                return await UserSoQuyManager.FindOrLinkAsync(identity);
            }
        }

        private async Task<UserEntity> CreateAccountAsync(ExternalIdentity identity, string fullName, CancellationToken cancellationToken)
        {
            await UnitOfWork.BeginTransactionAsync(cancellationToken);
            try
            {
                var user = await UserSoQuyManager.CreateFromExternalAsync(identity, fullName);
                await UnitOfWork.CommitTransactionAsync(cancellationToken);
                return user;
            }
            catch (DuplicateKeyException)
            {
                // Bấm nhiều lần: yêu cầu kia đã tạo xong → đăng nhập vào tài khoản đó, không tạo cái thứ hai
                await UnitOfWork.RollbackTransactionAsync(CancellationToken.None);
                return await FindAccountAsync(identity)
                    ?? throw new BusinessException(ErrorCode.RegistrationFailed, ErrorMessage.RegistrationFailed);
            }
            catch
            {
                await UnitOfWork.RollbackTransactionAsync(CancellationToken.None);
                throw;
            }
        }

        /// <summary>
        /// Cấp cặp token cho một phiên và lưu refresh token. Dùng chung cho đăng nhập (phiên mới) và làm mới (giữ phiên cũ).
        /// </summary>
        private async Task<AuthResponseDto> IssueTokenAsync(UserEntity user, Guid sessionId, string? deviceName,
            Domain.Entities.Auths.RefreshTokenEntity? replaced, CancellationToken cancellationToken)
        {
            var infoToken = await AuthManager.GenerateJwtToken(user, sessionId);
            await RefreshTokenManager.CreateAsync(user.Id, sessionId, infoToken.RefreshToken, infoToken.AccessToken, deviceName, replaced, cancellationToken);
            await UnitOfWork.CommitAsync(cancellationToken);
            return Mapper.Map<AuthResponseDto>(infoToken);
        }

        /// <summary>Tên trong JSON <c>user</c> của Apple, xếp họ trước tên sau; JSON sai → rỗng (tên không bắt buộc ở bước này)</summary>
        private static string ReadAppleUserName(string? userJson)
        {
            if (userJson.IsNullOrEmpty()) return string.Empty;
            try
            {
                using var document = JsonDocument.Parse(userJson!);
                if (document.RootElement.ValueKind != JsonValueKind.Object
                    || !document.RootElement.TryGetProperty("name", out var name) || name.ValueKind != JsonValueKind.Object)
                    return string.Empty;
                return LimitName($"{ReadString(name, "lastName")} {ReadString(name, "firstName")}");
            }
            catch (JsonException)
            {
                return string.Empty;
            }
        }

        private static string? ReadString(JsonElement element, string property) =>
            element.TryGetProperty(property, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;

        private static string LimitName(string? name)
        {
            var value = name?.Trim() ?? string.Empty;
            return value.Length <= UserFieldConstants.FullNameMaxLength ? value : value[..UserFieldConstants.FullNameMaxLength].TrimEnd();
        }
    }
}
