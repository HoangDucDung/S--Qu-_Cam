using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Logging;
using Project.SoQuy.Application.Contract.DTOs.Auths;
using Project.SoQuy.Application.Contract.Services.Auths;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Integrations.Email;
using Project.SoQuy.Domain.Integrations.Apple;
using Project.SoQuy.Domain.Integrations.Google;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Share.Constants.Auths;
using Project.SoQuy.Domain.Share.Enums;
using Project.SoQuy.Domain.Share.Enums.Auths;
using Project.SoQuy.Extension;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Emails;
using Project.SoQuy.Libs.Exceptions;
using Project.SoQuy.Libs.Helpers;

namespace Project.SoQuy.Application.Services.Auths
{
    /// <summary>
    /// Service xử lý đăng ký, đăng nhập, refresh token và logout.
    /// Orchestrate: gọi Manager → Repository → CommitAsync → map DTO.
    /// </summary>
    internal sealed class AuthService(ILazyloadProvider lazyloadProvider) : SoQuyServiceBase<AuthService>(lazyloadProvider), IAuthService
    {
        private IGoogleService GoogleService => _lazyloadProvider.LazyGetRequiredService<IGoogleService>();
        private IAppleService AppleService => _lazyloadProvider.LazyGetRequiredService<IAppleService>();
        private IAuthManager AuthManager => _lazyloadProvider.LazyGetRequiredService<IAuthManager>();
        private IUserSoQuyManager UserSoQuyManager => _lazyloadProvider.LazyGetRequiredService<IUserSoQuyManager>();
        private IAuthRepository AuthRepository => _lazyloadProvider.LazyGetRequiredService<IAuthRepository>();
        private IRefreshTokenManager RefreshTokenManager => _lazyloadProvider.LazyGetRequiredService<IRefreshTokenManager>();
        private IUnitOfWork UnitOfWork => _lazyloadProvider.LazyGetRequiredService<IUnitOfWork>();
        private IEmailService EmailService => _lazyloadProvider.LazyGetRequiredService<IEmailService>();

        public async Task<AuthResponseDto> RegisterAsync(RegisterDto registerDto, CancellationToken cancellationToken = default)
        {
            var user = await UserSoQuyManager.CreateDataUser(new()
            {
                Email = registerDto.Email,
                // Họ tên không bắt buộc: bỏ trống → phần trước @ của email (luôn có tên hiển thị)
                FullName = string.IsNullOrWhiteSpace(registerDto.FullName)
                    ? registerDto.Email.Split('@')[0]
                    : registerDto.FullName.Trim(),
                Password = registerDto.Password,
                UserName = registerDto.UserName,
                AcceptedLegalVersion = registerDto.AcceptedLegalVersion,
            }, cancellationToken);

            // Gửi email xác thực; lỗi gửi KHÔNG chặn đăng ký — người dùng bấm "Gửi lại mã" ở màn xác thực
            var token = await AuthManager.GenerateTwoFactorTokenAsync(user!, "Email");
            try
            {
                await SendAuthEmailAsync(user!, AuthEmailKind.VerifyEmail, token, cancellationToken);
            }
            catch (EmailSendException ex)
            {
                Logger.LogWarning(ex, "Không gửi được email xác thực cho {Email}", EmailAddressMask.Mask(user!.Email));
            }

            // Trả về response trống vì yêu cầu xác thực email trước khi đăng nhập
            return new AuthResponseDto { Email = user!.Email! };
        }

        public async Task<AuthResponseDto> LoginAsync(LoginDto loginDto)
        {
            var user = await UserSoQuyManager.FindByEmailOrUserNameAsync(loginDto.Email)
                ?? throw new AuthException(ErrorCode.InvalidCredentials, ErrorMessage.InvalidCredentials);

            if (!user.EmailConfirmed)
            {
                throw new AuthException(ErrorCode.EmailNotConfirmed, ErrorMessage.EmailNotConfirmed);
            }

            var result = await AuthManager.CheckPasswordSignInAsync(user, loginDto.Password, lockoutOnFailure: false);

            if (result.RequiresTwoFactor)
            {
                var twoFaToken = await AuthManager.GenerateTwoFactorTokenAsync(user, "Email")
                    ?? throw new AuthException(ErrorCode.CreateTokenFailer, $"Enable 2FA: {ErrorMessage.CreateTokenFailer}");

                await SendAuthEmailOrThrowAsync(user, AuthEmailKind.LoginTwoFactor, twoFaToken);
                return new AuthResponseDto { RequiresTwoFactor = true, Email = user.Email! };
            }

            if (!result.Succeeded)
            {
                throw new AuthException(ErrorCode.InvalidCredentials, ErrorMessage.InvalidCredentials);
            }

            return await GenerateAndPersistTokenAsync(user, deviceName: null);
        }

        public async Task ChangePasswordAsync(Guid userId, ChangePasswordDto dto, CancellationToken cancellationToken = default)
        {
            var user = await UserSoQuyManager.FindByIdAsync(userId)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            var newPassword = dto.NewPassword ?? string.Empty;
            if (!IsValidPassword(newPassword))
                throw new BusinessException(ErrorCode.InvalidPassword, ErrorMessage.InvalidNewPassword);

            string? current = null;
            if (await UserSoQuyManager.HasPasswordAsync(user))
            {
                current = dto.CurrentPassword ?? string.Empty;
                // 422 (không phải 401) — app coi 401 là hết phiên và đăng xuất
                if (current.Length == 0 || !await UserSoQuyManager.CheckPasswordAsync(user, current))
                    throw new BusinessException(ErrorCode.CurrentPasswordIncorrect, ErrorMessage.CurrentPasswordIncorrect);
                if (current == newPassword)
                    throw new BusinessException(ErrorCode.InvalidPassword, ErrorMessage.NewPasswordSameAsCurrent);
            }

            var errors = await UserSoQuyManager.SetPasswordAsync(user, current, newPassword);
            if (errors.Count > 0)
                throw new BusinessException(ErrorCode.InvalidPassword, ErrorMessage.InvalidNewPassword);
        }

        public async Task RequestPasswordResetAsync(ForgotPasswordDto dto, CancellationToken cancellationToken = default)
        {
            var email = dto.Email?.Trim();
            if (email.IsNullOrEmpty())
                throw new BusinessException(ErrorCode.ContentIsEmpty, $"Email: {ErrorMessage.ContentIsEmpty}");

            var user = await UserSoQuyManager.FindByEmailAsync(email);
            if (user is null)
            {
                // Không lộ email nào có tài khoản: trả thành công như thường, chỉ ghi log (email đã che)
                Logger.LogInformation("Quên mật khẩu: email chưa đăng ký {Email}", EmailAddressMask.Mask(email));
                return;
            }

            var code = await AuthManager.GeneratePasswordResetCodeAsync(user);
            await SendAuthEmailOrThrowAsync(user, AuthEmailKind.ResetPasswordCode, code, cancellationToken);
        }

        public async Task ResetPasswordWithCodeAsync(ResetPasswordWithCodeDto dto, CancellationToken cancellationToken = default)
        {
            var email = dto.Email?.Trim();
            var user = email.IsNullOrEmpty() ? null : await UserSoQuyManager.FindByEmailAsync(email);
            // Email không có tài khoản → báo như mã sai (không lộ tài khoản)
            if (user is null)
                throw new BusinessException(ErrorCode.PasswordResetCodeInvalid, ErrorMessage.PasswordResetCodeInvalid);

            await AuthManager.VerifyPasswordResetCodeAsync(user, dto.Code ?? string.Empty);

            var password = TemporaryPasswordGenerator.Generate(PasswordResetConstants.TemporaryPasswordLength,
                PasswordResetConstants.Uppercase, PasswordResetConstants.Lowercase, PasswordResetConstants.Digits);
            var errors = await UserSoQuyManager.ResetPasswordAsync(user, password);
            if (errors.Count > 0)
            {
                Logger.LogError("Đặt lại mật khẩu thất bại cho {Email}: {Errors}", EmailAddressMask.Mask(user.Email), string.Join("; ", errors));
                throw new BusinessException(ErrorCode.PasswordFailer, ErrorMessage.PasswordResetFailed);
            }

            // Quên / mất mật khẩu có thể do bị lộ → đăng xuất mọi thiết bị
            await RefreshTokenManager.RevokeAllAsync(user.Id, cancellationToken);
            await UnitOfWork.CommitAsync(cancellationToken);

            await SendTemporaryPasswordEmailOrThrowAsync(user, password, cancellationToken);
        }

        /// <summary>Khớp cấu hình Identity (MySqlConfiguration): ≥ 6 ký tự, chữ thường, chữ hoa, số</summary>
        private static bool IsValidPassword(string password) =>
            password.Length >= 6 && password.Any(char.IsLower) && password.Any(char.IsUpper) && password.Any(char.IsDigit);

        public async Task<AuthResponseDto> LoginGoogleAsync(LoginGoogleDto loginGoogleDto, CancellationToken cancellationToken = default)
        {
            if (loginGoogleDto.Token.IsNullOrEmpty())
                throw new AuthException(ErrorCode.ContentIsEmpty, $"Token: {ErrorMessage.InvalidToken}");

            var userInfo = await GoogleService.GetGoogleUserInfoByTokenAsync(loginGoogleDto.Token, cancellationToken)
                ?? throw new AuthException(ErrorCode.NotFoundExtenal, $"Google: {ErrorMessage.NotFoundExtenal}");

            if (userInfo.Email.IsNullOrEmpty())
                throw new AuthException(ErrorCode.ContentIsEmpty, $"Email: {ErrorMessage.InvalidToken}");

            var user = await UserSoQuyManager.FindByEmailAsync(userInfo.Email);

            if (user == null)
            {
                // Tạo mới tài khoản
                user = await UserSoQuyManager.CreateDataUser(new()
                {
                    Email = userInfo.Email,
                    FullName = userInfo.Name ?? string.Empty,
                    Provider = ProviderLogin.Google,
                    ProviderKey = userInfo.Sub!,
                    AvatarUrl = userInfo.Picture ?? string.Empty,
                    // Chỉ khi TẠO tài khoản mới; đăng nhập lại tài khoản có sẵn không đổi dữ liệu đồng ý
                    AcceptedLegalVersion = loginGoogleDto.AcceptedLegalVersion,
                }, cancellationToken)
                    ?? throw new AuthException(ErrorCode.RegistrationFailed, $"Google: ErrorMessage.RegistrationFailed");
            }
            else if (string.IsNullOrEmpty(user.AvatarStoredFileName) && user.AvatarUrl != (userInfo.Picture ?? string.Empty))
            {
                // Cập nhật avatar theo Google — CHỈ khi người dùng chưa tự tải ảnh lên
                user.AvatarUrl = userInfo.Picture ?? string.Empty;
                await AuthRepository.UpdateAsync(user, cancellationToken);
                await UnitOfWork.CommitAsync(cancellationToken);
            }

            return await GenerateAndPersistTokenAsync(user, deviceName: null, cancellationToken);
        }

        public async Task<AuthResponseDto> LoginAppleAsync(LoginAppleDto loginAppleDto, CancellationToken cancellationToken = default)
        {
            if (loginAppleDto.IdentityToken.IsNullOrEmpty())
                throw new AuthException(ErrorCode.InvalidToken, $"Token: {ErrorMessage.InvalidToken}");

            var userInfo = await AppleService.ValidateIdentityTokenAsync(loginAppleDto.IdentityToken, loginAppleDto.Nonce, cancellationToken)
                ?? throw new AuthException(ErrorCode.InvalidToken, $"Apple: {ErrorMessage.InvalidToken}");

            // Apple luôn gửi email trong token khi app xin quyền email (có thể là email chuyển tiếp ẩn danh)
            if (userInfo.Email.IsNullOrEmpty())
                throw new AuthException(ErrorCode.InvalidToken, $"Email: {ErrorMessage.InvalidToken}");

            var user = await UserSoQuyManager.FindByEmailAsync(userInfo.Email!);

            if (user == null)
            {
                // Apple không có ảnh; họ tên chỉ có ở lần đăng nhập đầu tiên (app gửi kèm)
                user = await UserSoQuyManager.CreateDataUser(new()
                {
                    Email = userInfo.Email!,
                    FullName = loginAppleDto.FullName?.Trim() ?? string.Empty,
                    Provider = ProviderLogin.Apple,
                    ProviderKey = userInfo.Sub,
                    AvatarUrl = string.Empty,
                    // Chỉ khi TẠO tài khoản mới, như Google
                    AcceptedLegalVersion = loginAppleDto.AcceptedLegalVersion,
                }, cancellationToken)
                    ?? throw new AuthException(ErrorCode.RegistrationFailed, $"Apple: {ErrorMessage.RegistrationFailed}");
            }

            return await GenerateAndPersistTokenAsync(user, deviceName: null, cancellationToken);
        }

        public async Task<AuthResponseDto> VerifyEmailAsync(VerifyEmailDto dto, CancellationToken cancellationToken = default)
        {
            var user = await UserSoQuyManager.FindByEmailAsync(dto.Email)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            await AuthManager.ActiveAccountByEmailAsync(user, "Email", dto.Token);

            // Vừa đăng ký xong → đăng nhập luôn. Tài khoản bật 2FA vẫn phải qua bước đăng nhập + mã 2FA.
            if (user.TwoFactorEnabled)
                return new AuthResponseDto { Email = user.Email! };

            return await GenerateAndPersistTokenAsync(user, deviceName: null, cancellationToken);
        }

        public async Task ResendVerificationEmailAsync(string email, CancellationToken cancellationToken = default)
        {
            var user = await UserSoQuyManager.FindByEmailAsync(email)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            if (user.EmailConfirmed)
                throw new AuthException(ErrorCode.InvalidToken, "Email này đã được xác thực rồi.");

            var token = await AuthManager.GenerateTwoFactorTokenAsync(user!, "Email")
                ?? throw new AuthException(ErrorCode.CreateTokenFailer, $"Enable 2FA: {ErrorMessage.CreateTokenFailer}");

            await SendAuthEmailOrThrowAsync(user, AuthEmailKind.ResendVerification, token, cancellationToken);
        }

        public async Task Enable2FAAsync(Guid userId)
        {
            var user = await UserSoQuyManager.FindByIdAsync(userId)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            var token = await AuthManager.GenerateTwoFactorTokenAsync(user, "Email")
                ?? throw new AuthException(ErrorCode.CreateTokenFailer, $"Enable 2FA: {ErrorMessage.CreateTokenFailer}");

            await SendAuthEmailOrThrowAsync(user, AuthEmailKind.EnableTwoFactor, token);
        }

        public async Task ConfirmEnable2FAAsync(Guid userId, ConfirmEnable2FADto dto)
        {
            var user = await UserSoQuyManager.FindByIdAsync(userId)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            await AuthManager.VerifyTwoFactorTokenAsync(user, "Email", dto.Code);
        }

        public async Task<AuthResponseDto> Verify2FALoginAsync(Verify2FALoginDto dto, CancellationToken cancellationToken = default)
        {
            var user = await UserSoQuyManager.FindByEmailAsync(dto.Email)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            await AuthManager.VerifyTwoFactorTokenAsync(user, "Email", dto.Code);

            return await GenerateAndPersistTokenAsync(user, deviceName: null);
        }

        public async Task<AuthResponseDto> RefreshTokenAsync(RefreshTokenRequestDto dto, CancellationToken cancellationToken = default)
        {
            var entity = await RefreshTokenManager.ValidateAndRevokeAsync(dto.RefreshToken, dto.AccessToken, cancellationToken);

            var user = await UserSoQuyManager.FindByIdAsync(entity.UserId)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            var infoToken = await AuthManager.GenerateJwtToken(user);

            await RefreshTokenManager.CreateAsync(user.Id, infoToken.RefreshToken, infoToken.AccessToken, dto.DeviceName, cancellationToken);
            await UnitOfWork.CommitAsync(cancellationToken);

            return Mapper.Map<AuthResponseDto>(infoToken);
        }

        public async Task LogoutAsync(RefreshTokenRequestDto dto, CancellationToken cancellationToken = default)
        {
            await RefreshTokenManager.RevokeAsync(dto.RefreshToken, cancellationToken);
            await UnitOfWork.CommitAsync(cancellationToken);
        }

        /// <summary>
        /// Dựng email chứa mã (nội dung <see cref="AuthEmailConstants"/> + khung <see cref="EmailLayout"/>) và gửi tới
        /// email của tài khoản. Ném <see cref="EmailSendException"/> khi không gửi được.
        /// </summary>
        private Task SendAuthEmailAsync(UserEntity user, AuthEmailKind kind, string code, CancellationToken cancellationToken = default)
        {
            var rendered = EmailLayout.Render(AuthEmailConstants.Of(kind), code, user.FullName);
            var message = new EmailMessage(user.Email!, rendered.Subject, rendered.HtmlBody, rendered.TextBody, kind.ToString());
            return EmailService.SendEmailAsync(message, cancellationToken);
        }

        /// <summary>
        /// Như <see cref="SendAuthEmailAsync"/> nhưng gửi lỗi → 422 / 1021 để app báo "không gửi được mã".
        /// KHÔNG dùng AuthException (401) — app coi 401 là hết phiên và đăng xuất (luồng bật 2 lớp).
        /// </summary>
        private async Task SendAuthEmailOrThrowAsync(UserEntity user, AuthEmailKind kind, string code, CancellationToken cancellationToken = default)
        {
            try
            {
                await SendAuthEmailAsync(user, kind, code, cancellationToken);
            }
            catch (EmailSendException ex)
            {
                Logger.LogError(ex, "Không gửi được email {Kind} cho {Email}", kind, EmailAddressMask.Mask(user.Email));
                throw new BusinessException(ErrorCode.EmailSendFailed, ErrorMessage.EmailSendFailed);
            }
        }

        /// <summary>
        /// Gửi email mật khẩu mới — khung <see cref="EmailLayout.RenderTemporaryPassword"/>, nội dung
        /// <see cref="AuthEmailConstants.TemporaryPassword"/>. Gửi lỗi → 422 / 1021. Mật khẩu KHÔNG vào log.
        /// </summary>
        private async Task SendTemporaryPasswordEmailOrThrowAsync(UserEntity user, string password, CancellationToken cancellationToken)
        {
            var rendered = EmailLayout.RenderTemporaryPassword(
                AuthEmailConstants.TemporaryPassword, password, AuthEmailConstants.TemporaryPasswordAdvice, user.FullName);
            var message = new EmailMessage(
                user.Email!, rendered.Subject, rendered.HtmlBody, rendered.TextBody, AuthEmailConstants.TemporaryPasswordCategory);
            try
            {
                await EmailService.SendEmailAsync(message, cancellationToken);
            }
            catch (EmailSendException ex)
            {
                Logger.LogError(ex, "Không gửi được email mật khẩu mới cho {Email}", EmailAddressMask.Mask(user.Email));
                throw new BusinessException(ErrorCode.EmailSendFailed, ErrorMessage.EmailSendFailed);
            }
        }

        /// <summary>
        /// Sinh JWT + RefreshToken, lưu RefreshToken vào DB và trả về <see cref="AuthResponseDto"/>.
        /// Dùng chung cho tất cả login flows (email, Google, 2FA).
        /// </summary>
        private async Task<AuthResponseDto> GenerateAndPersistTokenAsync(UserEntity user, string? deviceName, CancellationToken cancellationToken = default)
        {
            var infoToken = await AuthManager.GenerateJwtToken(user);
            await RefreshTokenManager.CreateAsync(user.Id, infoToken.RefreshToken, infoToken.AccessToken, deviceName, cancellationToken);
            await UnitOfWork.CommitAsync(cancellationToken);
            return Mapper.Map<AuthResponseDto>(infoToken);
        }
    }
}
