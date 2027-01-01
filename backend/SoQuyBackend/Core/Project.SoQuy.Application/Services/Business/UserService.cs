using Project.SoQuy.Domain.Integrations.Apple;
using System.Net;
using Microsoft.AspNetCore.Identity;
using Project.SoQuy.Application.Contract.DTOs.Business;
using Project.SoQuy.Application.Contract.Services.Business;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Managers.Base;
using Project.SoQuy.Domain.Models.Business;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Share.Constants.Base;
using Project.SoQuy.Domain.Share.Enums.Storage;
using Project.SoQuy.Domain.Storage;
using Project.SoQuy.Extension;
using Microsoft.Extensions.Logging;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Services.Business
{
    internal sealed class UserService(ILazyloadProvider lazyloadProvider) : SoQuyServiceBase<UserService>(lazyloadProvider), IUserService
    {
        private IUserSoQuyManager UserManager => _lazyloadProvider.LazyGetRequiredService<IUserSoQuyManager>();
        private IAccountDeletionRepository AccountDeletionRepository => _lazyloadProvider.LazyGetRequiredService<IAccountDeletionRepository>();
        private IUnitOfWork UnitOfWork => _lazyloadProvider.LazyGetRequiredService<IUnitOfWork>();
        private IFileStorage FileStorage => _lazyloadProvider.LazyGetRequiredService<IFileStorage>();
        private IImageUploadManager ImageManager => _lazyloadProvider.LazyGetRequiredService<IImageUploadManager>();
        private IAppleService AppleService => _lazyloadProvider.LazyGetRequiredService<IAppleService>();

        /// <summary>Giờ UTC, test thay được</summary>
        internal Func<DateTime> Clock { get; set; } = () => DateTime.UtcNow;

        public async Task<UserInfoDto> GetUserInfoAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            var user = await UserManager.FindByIdAsync(userId);
            return Mapper.Map<UserInfoDto>(user);
        }

        public async Task<UserInfoDto> UpdateUserInfoAsync(Guid userId, UpdateUserInfoDto input, CancellationToken cancellationToken = default)
        {
            var user = await UserManager.FindByIdAsync(userId)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            await UserManager.UpdateProfileAsync(user, input.FullName, input.PhoneNumber, cancellationToken);
            return Mapper.Map<UserInfoDto>(user);
        }

        public async Task<UserInfoDto> AcceptLegalAsync(Guid userId, LegalAcceptanceDto dto, CancellationToken cancellationToken = default)
        {
            // Kiểm tra phiên bản trước khi chạm DB: app đang xem bản cũ → hỏi lại bản hiện hành
            if (dto.Version?.Trim() != LegalConstants.CurrentVersion)
                throw new BusinessException(ErrorCode.LegalVersionOutdated, ErrorMessage.LegalVersionOutdated, HttpStatusCode.Conflict);

            var user = await UserManager.FindByIdAsync(userId)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            await UserManager.AcceptLegalAsync(user, LegalConstants.CurrentVersion, cancellationToken);
            return Mapper.Map<UserInfoDto>(user);
        }

        public async Task<UserInfoDto> UpdateAvatarAsync(Guid userId, AvatarUploadDto file, CancellationToken cancellationToken = default)
        {
            var user = await UserManager.FindByIdAsync(userId)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            // Không có tệp → 3011; sai định dạng / quá dung lượng → 3006 / 3007
            var upload = file is null || file.SizeBytes <= 0 ? null : Mapper.Map<ImageUploadFile>(file);
            var contentType = await ImageManager.ValidateUploadAsync(upload, cancellationToken);

            var oldStoredFileName = user.AvatarStoredFileName;
            upload!.Content.Position = 0;
            var storedFileName = await FileStorage.SaveAsync(StorageArea.Avatars, userId, upload.Content, contentType, cancellationToken);
            try
            {
                await UserManager.SetAvatarAsync(user, storedFileName, FileStorage.GetPublicUrl(storedFileName), cancellationToken);
            }
            catch
            {
                // Lưu hồ sơ lỗi → dọn tệp vừa ghi, ảnh cũ giữ nguyên
                await SafeDeleteFileAsync(storedFileName, userId);
                throw;
            }

            // Xoá ảnh tự tải trước đó SAU khi lưu xong — tệ nhất còn tệp thừa
            if (!string.IsNullOrEmpty(oldStoredFileName) && oldStoredFileName != storedFileName)
                await SafeDeleteFileAsync(oldStoredFileName, userId);

            return Mapper.Map<UserInfoDto>(user);
        }

        public async Task<bool> IsAppleLinkedAsync(Guid userId) =>
            !(await GetAppleSubjectAsync(userId)).IsNullOrWhiteSpace();

        private async Task<string?> GetAppleSubjectAsync(Guid userId)
        {
            var user = await UserManager.FindByIdAsync(userId)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);
            return await UserManager.GetAppleSubjectAsync(user);
        }

        private async Task<bool> NeedsManualRevocationAsync(string? subject, string? code)
        {
            if (subject.IsNullOrWhiteSpace()) return false;
            if (code.IsNullOrWhiteSpace()) return true;

            try
            {
                using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(8));
                return !await AppleService.RevokeAsync(code, subject, timeout.Token);
            }
            catch (Exception)
            {
                // Không ghi nội dung lỗi HTTP hoặc token vào log.
                Logger.LogWarning("Không thể thu hồi quyền Apple sau khi xóa tài khoản");
                return true;
            }
        }

        public async Task<bool> DeleteAccountAsync(Guid userId, CancellationToken cancellationToken = default, string? appleAuthorizationCode = null)
        {
            var subject = await GetAppleSubjectAsync(userId);

            IReadOnlyList<string> files;
            IReadOnlyList<Guid> ownedFundIds;
            await UnitOfWork.BeginTransactionAsync(cancellationToken);
            try
            {
                // Câu đọc đầu tiên trong transaction: khóa quỹ rồi mới kiểm, để người vừa tham gia không bị bỏ sót
                ownedFundIds = await AccountDeletionRepository.LockOwnedFundsAsync(userId, cancellationToken);
                if (await AccountDeletionRepository.HasOwnedFundWithOtherAccountsAsync(userId, cancellationToken))
                    throw new BusinessException(ErrorCode.FundOwnershipTransferRequired, ErrorMessage.FundOwnershipTransferRequired, HttpStatusCode.Conflict);

                files = await AccountDeletionRepository.GetStoredFileNamesAsync(userId, cancellationToken);
                if (!await AccountDeletionRepository.DetachMembersAsync(userId, Clock(), cancellationToken))
                    throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);
                await AccountDeletionRepository.DeleteOwnedFundsAsync(userId, cancellationToken);
                if (!await AccountDeletionRepository.DeleteUserAsync(userId, cancellationToken))
                    throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);
                await UnitOfWork.CommitTransactionAsync(cancellationToken);
            }
            catch
            {
                await UnitOfWork.RollbackTransactionAsync(cancellationToken);
                throw;
            }

            var manualRevocation = await NeedsManualRevocationAsync(subject, appleAuthorizationCode);

            // Xoá tệp SAU commit — lỗi chỉ ghi log (tệ nhất còn tệp thừa); không dùng token của request đã xong việc
            foreach (var file in files)
            {
                try
                {
                    await FileStorage.DeleteAsync(file, CancellationToken.None);
                }
                catch (Exception ex)
                {
                    Logger.LogWarning(ex, "Xoá tài khoản {UserId}: không xoá được tệp {File}", userId, file);
                }
            }

            // Dọn hết thư mục <khu>/<userId>/ (mọi khu lưu trữ), kể cả tệp không còn dòng DB trỏ tới
            try
            {
                await FileStorage.DeleteOwnerAsync(userId, CancellationToken.None);
            }
            catch (Exception ex)
            {
                Logger.LogWarning(ex, "Xoá tài khoản {UserId}: không xoá được thư mục tệp", userId);
            }

            // Ảnh của các quỹ mất theo tài khoản nằm ở funds/<fundId>/
            foreach (var fundId in ownedFundIds)
            {
                try
                {
                    await FileStorage.DeleteOwnerAsync(fundId, CancellationToken.None);
                }
                catch (Exception ex)
                {
                    Logger.LogWarning(ex, "Xoá tài khoản {UserId}: không xoá được thư mục ảnh của quỹ {FundId}", userId, fundId);
                }
            }
            return manualRevocation;
        }

        /// <summary>Xoá tệp, lỗi chỉ ghi log (dữ liệu đã / không đổi — tệ nhất còn tệp thừa)</summary>
        private async Task SafeDeleteFileAsync(string storedFileName, Guid userId)
        {
            try
            {
                await FileStorage.DeleteAsync(storedFileName, CancellationToken.None);
            }
            catch (Exception ex)
            {
                Logger.LogWarning(ex, "Ảnh đại diện {UserId}: không xoá được tệp {File}", userId, storedFileName);
            }
        }
    }
}
