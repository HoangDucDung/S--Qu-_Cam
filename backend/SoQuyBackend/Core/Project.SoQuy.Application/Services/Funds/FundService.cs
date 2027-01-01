using System.Net;
using Microsoft.Extensions.Logging;
using Project.SoQuy.Application.Contract.DTOs.Funds;
using Project.SoQuy.Application.Contract.Services.Funds;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Managers.Base;
using Project.SoQuy.Domain.Managers.Funds;
using Project.SoQuy.Domain.Models.Business;
using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Repositories.Funds;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Domain.Share.Enums.Storage;
using Project.SoQuy.Domain.Storage;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Services.Funds
{
    internal sealed class FundService(ILazyloadProvider lazyloadProvider) : SoQuyServiceBase<FundService>(lazyloadProvider), IFundService
    {
        private IUserSoQuyManager UserManager => _lazyloadProvider.LazyGetRequiredService<IUserSoQuyManager>();
        private IFundManager FundManager => _lazyloadProvider.LazyGetRequiredService<IFundManager>();
        private IFundRepository FundRepository => _lazyloadProvider.LazyGetRequiredService<IFundRepository>();
        private IFundMemberRepository MemberRepository => _lazyloadProvider.LazyGetRequiredService<IFundMemberRepository>();
        private IFundAuditLogRepository AuditLogRepository => _lazyloadProvider.LazyGetRequiredService<IFundAuditLogRepository>();
        private IUnitOfWork UnitOfWork => _lazyloadProvider.LazyGetRequiredService<IUnitOfWork>();
        private IFileStorage FileStorage => _lazyloadProvider.LazyGetRequiredService<IFileStorage>();
        private IImageUploadManager ImageManager => _lazyloadProvider.LazyGetRequiredService<IImageUploadManager>();
        private IStorageConfig StorageConfig => _lazyloadProvider.LazyGetRequiredService<IStorageConfig>();

        /// <summary>Giờ UTC, test thay được</summary>
        internal Func<DateTime> Clock { get; set; } = () => DateTime.UtcNow;

        public async Task<CreateFundResultDto> CreateAsync(Guid userId, CreateFundDto input, CancellationToken cancellationToken = default)
        {
            var user = await UserManager.FindByIdAsync(userId)
                ?? throw new AuthException(ErrorCode.AccountNotFound, ErrorMessage.AccountNotFound);

            var now = Clock();
            var requestId = input.RequestId!.Value;
            var fund = FundManager.Create(Mapper.Map<FundInfo>(input), requestId, userId, now);
            var owner = FundManager.CreateOwnerMember(fund, user.FullName, now);
            await FundRepository.AddAsync(fund, cancellationToken);
            await MemberRepository.AddAsync(owner, cancellationToken);
            await AuditLogRepository.AddAsync(FundManager.LogCreated(fund, owner, now), cancellationToken);

            // Quỹ mới chỉ có chủ quỹ
            var overview = new FundOverview { Fund = fund, OwnerName = user.FullName, MemberCount = 1 };
            var created = true;
            try
            {
                await UnitOfWork.CommitAsync(cancellationToken);
            }
            catch (DuplicateKeyException)
            {
                // Lần gửi trước (hoặc yêu cầu chạy song song) đã tạo xong: trả quỹ như đã lưu, không ghi đè
                var saved = await FundRepository.GetByCreateRequestAsync(requestId, userId, cancellationToken);
                overview = (saved is null ? null : await FundRepository.GetOverviewAsync(saved.Id, userId, cancellationToken))
                    ?? throw new BusinessException(ErrorCode.FundCreateConflict, ErrorMessage.FundCreateConflict, HttpStatusCode.Conflict);
                created = false;
            }

            var detail = await ToDetailAsync(overview, userId, cancellationToken);
            return new CreateFundResultDto { Fund = detail, Created = created };
        }

        public async Task<IReadOnlyList<FundSummaryDto>> GetMineAsync(Guid userId, CancellationToken cancellationToken = default)
        {
            var funds = await FundRepository.GetByUserAsync(userId, cancellationToken);
            return [.. funds.Select(fund =>
            {
                var dto = Mapper.Map<FundSummaryDto>(fund);
                dto.IsOwner = fund.OwnerUserId == userId;
                dto.ImageUrl = ToImageUrl(fund.ImageStoredFileName);
                return dto;
            })];
        }

        public async Task<FundDetailDto> GetDetailAsync(Guid userId, Guid fundId, CancellationToken cancellationToken = default)
        {
            var overview = await FundRepository.GetOverviewAsync(fundId, userId, cancellationToken)
                ?? throw new BusinessException(ErrorCode.FundNotFound, ErrorMessage.FundNotFound, HttpStatusCode.NotFound);
            return await ToDetailAsync(overview, userId, cancellationToken);
        }

        public async Task<FundDetailDto> UpdateAsync(Guid userId, Guid fundId, UpdateFundDto input, CancellationToken cancellationToken = default)
        {
            await EditAsync(userId, fundId, (fund, now) => FundManager.UpdateInfo(fund, Mapper.Map<FundInfo>(input), now), cancellationToken);
            return await GetDetailAsync(userId, fundId, cancellationToken);
        }

        public async Task<FundDetailDto> SetImageAsync(Guid userId, Guid fundId, FundImageUploadDto file, CancellationToken cancellationToken = default)
        {
            // Kiểm quyền trước khi ghi tệp, không theo dõi thay đổi và chưa mở transaction: không giữ khóa trong lúc nhận tệp
            var current = await FundRepository.GetAsync(fundId, cancellationToken);
            var member = current is null ? null : await MemberRepository.GetByUserAsync(fundId, userId, cancellationToken);
            FundManager.EnsureOwner(current, member);

            // Không có tệp → 3011; sai định dạng / quá dung lượng → 3006 / 3007
            var upload = file.SizeBytes <= 0 ? null : Mapper.Map<ImageUploadFile>(file);
            var contentType = await ImageManager.ValidateUploadAsync(upload, StorageConfig.MaxFundImageSizeBytes, cancellationToken);
            var storedFileName = await FileStorage.SaveAsync(StorageArea.Funds, fundId, upload!.Content, contentType, cancellationToken);

            string? oldStoredFileName = null;
            try
            {
                await EditAsync(userId, fundId, (fund, now) =>
                {
                    oldStoredFileName = fund.ImageStoredFileName;
                    return FundManager.SetImage(fund, storedFileName, now);
                }, cancellationToken);
            }
            catch
            {
                // Lưu lỗi, hoặc quỹ vừa bị xóa / đổi chủ → dọn tệp vừa ghi, ảnh cũ giữ nguyên
                await SafeDeleteFileAsync(storedFileName, fundId);
                throw;
            }

            if (oldStoredFileName is not null) await SafeDeleteFileAsync(oldStoredFileName, fundId);
            return await GetDetailAsync(userId, fundId, cancellationToken);
        }

        public async Task<FundDetailDto> RemoveImageAsync(Guid userId, Guid fundId, CancellationToken cancellationToken = default)
        {
            string? oldStoredFileName = null;
            await EditAsync(userId, fundId, (fund, now) =>
            {
                oldStoredFileName = fund.ImageStoredFileName;
                return FundManager.SetImage(fund, null, now);
            }, cancellationToken);

            if (oldStoredFileName is not null) await SafeDeleteFileAsync(oldStoredFileName, fundId);
            return await GetDetailAsync(userId, fundId, cancellationToken);
        }

        public Task DeleteAsync(Guid userId, Guid fundId, CancellationToken cancellationToken = default) =>
            WithOwnerLockAsync(userId, fundId, async (fund, owner) =>
            {
                var hasOtherAccounts = await MemberRepository.HasOtherAccountsAsync(fundId, fund.OwnerUserId, cancellationToken);
                FundManager.EnsureDeletable(fund, hasOtherAccounts);

                var now = Clock();
                FundManager.MarkDeleted(fund, await MemberRepository.GetByFundAsync(fundId, cancellationToken), now);
                await AuditLogRepository.AddAsync(FundManager.LogDeleted(fund, owner, now), cancellationToken);
            }, cancellationToken);

        /// <summary>Sửa quỹ dưới khóa, có thay đổi thì thêm một dòng nhật ký</summary>
        private Task EditAsync(Guid userId, Guid fundId, Func<FundEntity, DateTime, IReadOnlyList<FundChange>> edit, CancellationToken cancellationToken) =>
            WithOwnerLockAsync(userId, fundId, async (fund, owner) =>
            {
                var now = Clock();
                var changes = edit(fund, now);
                if (changes.Count > 0)
                    await AuditLogRepository.AddAsync(FundManager.LogUpdated(fund, owner, changes, now), cancellationToken);
            }, cancellationToken);

        /// <summary>
        /// Mở transaction → khóa dòng quỹ (câu đọc đầu tiên) → kiểm người gọi là chủ quỹ → <paramref name="action"/> → commit một lần.
        /// Lỗi ở bất kỳ bước nào → rollback rồi ném lại.
        /// </summary>
        private async Task WithOwnerLockAsync(Guid userId, Guid fundId, Func<FundEntity, FundMemberEntity, Task> action, CancellationToken cancellationToken)
        {
            await UnitOfWork.BeginTransactionAsync(cancellationToken);
            try
            {
                var fund = await FundRepository.GetForUpdateAsync(fundId, cancellationToken);
                var member = fund is null ? null : await MemberRepository.GetByUserAsync(fundId, userId, cancellationToken);
                FundManager.EnsureOwner(fund, member);

                await action(fund, member);

                // Không hủy giữa chừng khi đang commit: sẽ không biết DB đã lưu hay chưa (VD xóa nhầm tệp ảnh vừa lưu)
                await UnitOfWork.CommitTransactionAsync(CancellationToken.None);
            }
            catch
            {
                await UnitOfWork.RollbackTransactionAsync(CancellationToken.None);
                throw;
            }
        }

        /// <summary>Xóa tệp ảnh, lỗi chỉ ghi log (tệ nhất còn tệp thừa, được dọn khi chủ quỹ xóa tài khoản)</summary>
        private async Task SafeDeleteFileAsync(string storedFileName, Guid fundId)
        {
            try
            {
                await FileStorage.DeleteAsync(storedFileName, CancellationToken.None);
            }
            catch (Exception ex)
            {
                Logger.LogWarning(ex, "Ảnh quỹ {FundId}: không xóa được tệp {File}", fundId, storedFileName);
            }
        }

        private async Task<FundDetailDto> ToDetailAsync(FundOverview overview, Guid userId, CancellationToken cancellationToken)
        {
            var fund = overview.Fund;
            // Đã có giao dịch thì lý do đã rõ, khỏi hỏi DB về thành viên
            var hasOtherAccounts = fund.FirstTransactionAt is null
                && await MemberRepository.HasOtherAccountsAsync(fund.Id, fund.OwnerUserId, cancellationToken);

            var dto = Mapper.Map<FundDetailDto>(overview);
            dto.IsOwner = fund.OwnerUserId == userId;
            dto.ImageUrl = ToImageUrl(fund.ImageStoredFileName);
            dto.DeleteBlockReason = FundManager.GetDeleteBlockReason(fund, hasOtherAccounts);
            return dto;
        }

        private string? ToImageUrl(string? storedFileName) =>
            string.IsNullOrEmpty(storedFileName) ? null : FileStorage.GetPublicUrl(storedFileName);
    }
}
