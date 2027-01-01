using System.Diagnostics.CodeAnalysis;
using System.Globalization;
using System.Net;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Share.Constants.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Extension;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Constants.ErrorMessage;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Domain.Managers.Funds
{
    internal sealed class FundManager(ILazyloadProvider lazyloadProvider) : ManagerBase<FundManager>(lazyloadProvider), IFundManager
    {
        public void EnsureMember([NotNull] FundEntity? fund, [NotNull] FundMemberEntity? member)
        {
            if (fund is null || fund.IsDeleted || member is null || member.IsDeleted || member.UserId is null || member.FundId != fund.Id)
                throw new BusinessException(ErrorCode.FundNotFound, ErrorMessage.FundNotFound, HttpStatusCode.NotFound);
        }

        public void EnsureOwner([NotNull] FundEntity? fund, [NotNull] FundMemberEntity? member)
        {
            EnsureMember(fund, member);
            if (member.UserId != fund.OwnerUserId)
                throw new BusinessException(ErrorCode.FundOwnerRequired, ErrorMessage.FundOwnerRequired, HttpStatusCode.Forbidden);
        }

        public FundEntity Create(FundInfo info, Guid requestId, Guid ownerUserId, DateTime now)
        {
            var fund = new FundEntity { OwnerUserId = ownerUserId, CreateRequestId = requestId, CreatedAt = now };
            Apply(fund, info);
            return fund;
        }

        public FundMemberEntity CreateOwnerMember(FundEntity fund, string fullName, DateTime now) => new()
        {
            FundId = fund.Id,
            UserId = fund.OwnerUserId,
            DisplayName = fullName.Truncate(FundFieldConstants.MemberDisplayNameMaxLength),
            CreatedAt = now
        };

        public FundAuditLogEntity LogCreated(FundEntity fund, FundMemberEntity actor, DateTime now) =>
            CreateLog(fund, actor, FundAuditAction.Created,
                Snapshot(fund).Where(x => x.Value is not null).Select(x => new FundChange(x.Field, null, x.Value)), now);

        public void EnsureTypeEditable(FundEntity fund)
        {
            if (fund.FirstTransactionAt is not null)
                throw new BusinessException(ErrorCode.FundTypeLocked, ErrorMessage.FundTypeLocked, HttpStatusCode.Conflict);
        }

        public IReadOnlyList<FundChange> UpdateInfo(FundEntity fund, FundInfo info, DateTime now)
        {
            if (info.Type != fund.Type || NormalizeCustomTypeName(info) != fund.CustomTypeName)
                EnsureTypeEditable(fund);

            var before = Snapshot(fund);
            Apply(fund, info);
            List<FundChange> changes = [.. before.Zip(Snapshot(fund))
                .Where(x => x.First.Value != x.Second.Value)
                .Select(x => new FundChange(x.First.Field, x.First.Value, x.Second.Value))];

            if (changes.Count > 0) fund.UpdatedAt = now;
            return changes;
        }

        public IReadOnlyList<FundChange> SetImage(FundEntity fund, string? storedFileName, DateTime now)
        {
            if (fund.ImageStoredFileName is null && storedFileName is null) return [];

            var change = new FundChange("image", ImageMark(fund.ImageStoredFileName), ImageMark(storedFileName));
            fund.ImageStoredFileName = storedFileName;
            fund.UpdatedAt = now;
            return [change];
        }

        private static string? ImageMark(string? storedFileName) => storedFileName is null ? null : "set";

        public FundAuditLogEntity LogUpdated(FundEntity fund, FundMemberEntity actor, IReadOnlyList<FundChange> changes, DateTime now) =>
            CreateLog(fund, actor, FundAuditAction.Updated, changes, now);

        public FundDeleteBlockReason GetDeleteBlockReason(FundEntity fund, bool hasOtherAccounts)
        {
            if (fund.FirstTransactionAt is not null) return FundDeleteBlockReason.HasTransactions;
            return hasOtherAccounts ? FundDeleteBlockReason.HasOtherMembers : FundDeleteBlockReason.None;
        }

        public void EnsureDeletable(FundEntity fund, bool hasOtherAccounts)
        {
            switch (GetDeleteBlockReason(fund, hasOtherAccounts))
            {
                case FundDeleteBlockReason.HasTransactions:
                    throw new BusinessException(ErrorCode.FundHasTransactions, ErrorMessage.FundHasTransactions, HttpStatusCode.Conflict);
                case FundDeleteBlockReason.HasOtherMembers:
                    throw new BusinessException(ErrorCode.FundHasOtherMembers, ErrorMessage.FundHasOtherMembers, HttpStatusCode.Conflict);
            }
        }

        public void MarkDeleted(FundEntity fund, IEnumerable<FundMemberEntity> members, DateTime now)
        {
            fund.IsDeleted = true;
            fund.UpdatedAt = now;
            foreach (var member in members)
            {
                member.IsDeleted = true;
                member.UpdatedAt = now;
            }
        }

        public FundAuditLogEntity LogDeleted(FundEntity fund, FundMemberEntity actor, DateTime now) =>
            CreateLog(fund, actor, FundAuditAction.Deleted, [], now);

        private static FundAuditLogEntity CreateLog(FundEntity fund, FundMemberEntity actor, FundAuditAction action, IEnumerable<FundChange> changes, DateTime now) => new()
        {
            FundId = fund.Id,
            ActorMemberId = actor.Id,
            Action = action,
            Changes = [.. changes],
            CreatedAt = now
        };

        /// <summary>Gán thông tin đã chuẩn hóa vào quỹ</summary>
        private static void Apply(FundEntity fund, FundInfo info)
        {
            fund.Name = info.Name.Trim();
            fund.Type = info.Type;
            fund.CustomTypeName = NormalizeCustomTypeName(info);
            fund.Description = NullIfBlank(info.Description);
            fund.RequiresApproval = info.RequiresApproval;
        }

        private static string? NormalizeCustomTypeName(FundInfo info) =>
            info.Type == FundType.Other ? NullIfBlank(info.CustomTypeName) : null;

        /// <summary>Giá trị các trường người dùng sửa được, đúng dạng ghi vào nhật ký</summary>
        private static (string Field, string? Value)[] Snapshot(FundEntity fund) =>
        [
            ("name", fund.Name),
            ("type", ((int)fund.Type).ToString(CultureInfo.InvariantCulture)),
            ("customTypeName", fund.CustomTypeName),
            ("description", fund.Description),
            ("requiresApproval", fund.RequiresApproval ? "true" : "false")
        ];

        private static string? NullIfBlank(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }
}
