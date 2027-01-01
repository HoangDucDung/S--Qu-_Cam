using AutoMapper;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Services.Funds;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Managers.Base;
using Project.SoQuy.Domain.Managers.Funds;
using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Repositories.Funds;
using Project.SoQuy.Domain.Share.Config;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Domain.Storage;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Application.Tests.TestSupport
{
    /// <summary>
    /// Dựng <see cref="FundService"/> với repository giả, manager và mapper THẬT. <see cref="Calls"/> ghi thứ tự khóa, đọc, lưu
    /// </summary>
    internal sealed class FundServiceFixture
    {
        public static readonly DateTime Now = new(2027, 1, 1, 8, 30, 0, DateTimeKind.Utc);

        public Mock<ILazyloadProvider> Provider { get; } = new();
        public Mock<IUserSoQuyManager> Users { get; } = new();
        public Mock<IFundRepository> Funds { get; } = new();
        public Mock<IFundMemberRepository> Members { get; } = new();
        public Mock<IFundAuditLogRepository> AuditLogs { get; } = new();
        public Mock<IUnitOfWork> UnitOfWork { get; } = new();
        public Mock<IFileStorage> Storage { get; } = new();
        public FundService Service { get; }

        public List<string> Calls { get; } = [];
        public List<FundAuditLogEntity> Logs { get; } = [];

        public UserEntity Owner { get; } = new() { Id = Guid.NewGuid(), FullName = "Nguyễn An" };
        public Guid MemberUserId { get; } = Guid.NewGuid();

        /// <summary>Quỹ có sẵn của <see cref="Owner"/>, <see cref="MemberUserId"/> là thành viên</summary>
        public FundEntity Fund { get; }

        public FundServiceFixture()
        {
            Fund = new FundEntity { Name = "Đà Lạt", Type = FundType.Travel, OwnerUserId = Owner.Id, CreatedAt = Now.AddDays(-1) };

            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            Register(loggerFactory.Object);
            Register<IMapper>(TestMapper.Instance);
            Register<IFundManager>(new FundManager(Provider.Object));
            Register(Users.Object);
            Register(Funds.Object);
            Register(Members.Object);
            Register(AuditLogs.Object);
            Register(UnitOfWork.Object);
            Register(Storage.Object);

            var storageConfig = new Mock<IStorageConfig>();
            storageConfig.SetupGet(x => x.MaxFileSizeBytes).Returns(5 * 1024 * 1024);
            storageConfig.SetupGet(x => x.MaxFundImageSizeBytes).Returns(10 * 1024 * 1024);
            storageConfig.SetupGet(x => x.AllowedContentTypes).Returns(["image/jpeg", "image/png", "image/webp"]);
            Register(storageConfig.Object);
            Register<IImageUploadManager>(new ImageUploadManager(Provider.Object));

            Users.Setup(x => x.FindByIdAsync(Owner.Id)).ReturnsAsync(Owner);
            AuditLogs.Setup(x => x.AddAsync(It.IsAny<FundAuditLogEntity>(), It.IsAny<CancellationToken>()))
                .Callback<FundAuditLogEntity, CancellationToken>((log, _) => Logs.Add(log)).Returns(Task.CompletedTask);
            Storage.Setup(x => x.GetPublicUrl(It.IsAny<string>())).Returns((string key) => $"/media/{key}");

            UnitOfWork.Setup(x => x.BeginTransactionAsync(It.IsAny<CancellationToken>())).Callback(() => Calls.Add("begin")).Returns(Task.CompletedTask);
            UnitOfWork.Setup(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>())).Callback(() => Calls.Add("commit")).Returns(Task.CompletedTask);
            UnitOfWork.Setup(x => x.RollbackTransactionAsync(It.IsAny<CancellationToken>())).Callback(() => Calls.Add("rollback")).Returns(Task.CompletedTask);

            Funds.Setup(x => x.GetForUpdateAsync(Fund.Id, It.IsAny<CancellationToken>())).Callback(() => Calls.Add("lock")).ReturnsAsync(Fund);
            Funds.Setup(x => x.GetAsync(Fund.Id, It.IsAny<CancellationToken>())).ReturnsAsync(Fund);
            foreach (var userId in new[] { Owner.Id, MemberUserId })
            {
                var member = new FundMemberEntity { FundId = Fund.Id, UserId = userId };
                Members.Setup(x => x.GetByUserAsync(Fund.Id, userId, It.IsAny<CancellationToken>())).Callback(() => Calls.Add("member")).ReturnsAsync(member);
                Funds.Setup(x => x.GetOverviewAsync(Fund.Id, userId, It.IsAny<CancellationToken>()))
                    .ReturnsAsync(() => new FundOverview { Fund = Fund, OwnerName = Owner.FullName, MemberCount = 2 });
            }

            Service = new FundService(Provider.Object) { Clock = () => Now };
        }

        public void Register<T>(T service) where T : notnull =>
            Provider.Setup(x => x.LazyGetRequiredService<T>()).Returns(service);

        /// <summary>Không lưu gì: không commit theo cách nào, không có nhật ký</summary>
        public void AssertNothingSaved()
        {
            UnitOfWork.Verify(x => x.CommitAsync(It.IsAny<CancellationToken>()), Times.Never);
            UnitOfWork.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
            Assert.Empty(Logs);
        }
    }
}
