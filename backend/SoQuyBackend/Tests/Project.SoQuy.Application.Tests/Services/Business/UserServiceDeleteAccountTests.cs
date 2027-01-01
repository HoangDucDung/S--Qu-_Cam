using AutoMapper;
using Microsoft.Extensions.Logging;
using Moq;
using Project.SoQuy.Application.Services.Business;
using Project.SoQuy.Domain.Entities;
using Project.SoQuy.Domain.Integrations.Apple;
using Project.SoQuy.Domain.Managers.Auths;
using Project.SoQuy.Domain.Repositories.Auths;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Domain.Storage;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.DependencyInjection;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Business
{
    /// <summary>
    /// DELETE /User — Hồ sơ → "Xoá tài khoản": xoá hẳn người dùng + toàn bộ lịch sử trong một transaction, tệp ảnh xoá sau commit
    /// </summary>
    public class UserServiceDeleteAccountTests
    {
        private readonly Mock<IUserSoQuyManager> _users = new();
        private readonly Mock<IAppleService> _apple = new();
        private readonly Mock<IAccountDeletionRepository> _deletion = new();
        private readonly Mock<IUnitOfWork> _uow = new();
        private readonly Mock<IFileStorage> _storage = new();
        private readonly UserService _service;
        private readonly Guid _userId = Guid.NewGuid();
        private readonly DateTime _now = new(2027, 1, 1, 8, 0, 0, DateTimeKind.Utc);

        public UserServiceDeleteAccountTests()
        {
            var provider = new Mock<ILazyloadProvider>();
            var loggerFactory = new Mock<ILoggerFactory>();
            loggerFactory.Setup(x => x.CreateLogger(It.IsAny<string>())).Returns(Mock.Of<ILogger>());
            var mapper = new MapperConfiguration(cfg => cfg.AddProfile<SoQuyAutoMapper>(), loggerFactory.Object).CreateMapper();

            provider.Setup(x => x.LazyGetRequiredService<ILoggerFactory>()).Returns(loggerFactory.Object);
            provider.Setup(x => x.LazyGetRequiredService<IMapper>()).Returns(mapper);
            provider.Setup(x => x.LazyGetRequiredService<IUserSoQuyManager>()).Returns(_users.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAppleService>()).Returns(_apple.Object);
            provider.Setup(x => x.LazyGetRequiredService<IAccountDeletionRepository>()).Returns(_deletion.Object);
            provider.Setup(x => x.LazyGetRequiredService<IUnitOfWork>()).Returns(_uow.Object);
            provider.Setup(x => x.LazyGetRequiredService<IFileStorage>()).Returns(_storage.Object);
            _service = new UserService(provider.Object) { Clock = () => _now };
            // Mặc định: không có quỹ nào
            _deletion.Setup(x => x.LockOwnedFundsAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync([]);
            _deletion.Setup(x => x.DetachMembersAsync(_userId, _now, It.IsAny<CancellationToken>())).ReturnsAsync(true);
            _deletion.Setup(x => x.DeleteOwnedFundsAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync([]);

            _users.Setup(x => x.FindByIdAsync(_userId)).ReturnsAsync(new UserEntity { Id = _userId, UserName = "an" });
        }

        [Theory]
        [InlineData("sub", "code", true, false)]
        [InlineData("sub", "code", false, true)]
        [InlineData("sub", null, false, true)]
        [InlineData(null, "code", false, false)]
        public async Task Apple_ChiThuHoiSauCommit_DungTaiKhoan(string? subject, string? code, bool revoked, bool manual)
        {
            var order = new List<string>();
            _users.Setup(x => x.GetAppleSubjectAsync(It.Is<UserEntity>(u => u.Id == _userId))).ReturnsAsync(subject);
            _deletion.Setup(x => x.GetStoredFileNamesAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync([]);
            _deletion.Setup(x => x.DeleteUserAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync(true);
            _uow.Setup(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>())).Callback(() => order.Add("commit")).Returns(Task.CompletedTask);
            _apple.Setup(x => x.RevokeAsync("code", "sub", It.IsAny<CancellationToken>()))
                .Callback(() => order.Add("revoke")).ReturnsAsync(revoked);

            Assert.Equal(subject != null, await _service.IsAppleLinkedAsync(_userId));
            Assert.Equal(manual, await _service.DeleteAccountAsync(_userId, default, code));
            if (subject != null && code != null)
                Assert.Equal(new[] { "commit", "revoke" }, order);
            else
            {
                Assert.Equal(new[] { "commit" }, order);
                _apple.VerifyNoOtherCalls();
            }
        }

        [Fact]
        public async Task DeleteAccount_XoaDuLieuTrongTransaction_RoiXoaTepSauCommit()
        {
            var order = new List<string>();
            _deletion.Setup(x => x.GetStoredFileNamesAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync(["a.jpg", "b.png"]);
            _deletion.Setup(x => x.DetachMembersAsync(_userId, _now, It.IsAny<CancellationToken>()))
                .Callback(() => order.Add("detach")).ReturnsAsync(true);
            _deletion.Setup(x => x.DeleteOwnedFundsAsync(_userId, It.IsAny<CancellationToken>()))
                .Callback(() => order.Add("funds")).ReturnsAsync([]);
            _deletion.Setup(x => x.DeleteUserAsync(_userId, It.IsAny<CancellationToken>()))
                .Callback(() => order.Add("delete")).ReturnsAsync(true);
            _uow.Setup(x => x.BeginTransactionAsync(It.IsAny<CancellationToken>())).Callback(() => order.Add("begin")).Returns(Task.CompletedTask);
            _uow.Setup(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>())).Callback(() => order.Add("commit")).Returns(Task.CompletedTask);
            _storage.Setup(x => x.DeleteAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .Callback<string, CancellationToken>((f, _) => order.Add($"file:{f}")).Returns(Task.CompletedTask);
            _storage.Setup(x => x.DeleteOwnerAsync(_userId, It.IsAny<CancellationToken>()))
                .Callback(() => order.Add("owner-folders")).Returns(Task.CompletedTask);

            await _service.DeleteAccountAsync(_userId);

            // cuối cùng xoá cả thư mục <khu>/<userId>/
            Assert.Equal(["begin", "detach", "funds", "delete", "commit", "file:a.jpg", "file:b.png", "owner-folders"], order);
            _uow.Verify(x => x.RollbackTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact]
        public async Task DeleteAccount_XoaTepLoi_VanThanhCong()
        {
            _deletion.Setup(x => x.GetStoredFileNamesAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync(["a.jpg", "b.jpg"]);
            _deletion.Setup(x => x.DeleteUserAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync(true);
            _storage.Setup(x => x.DeleteAsync("a.jpg", It.IsAny<CancellationToken>())).ThrowsAsync(new IOException("khoá tệp"));

            await _service.DeleteAccountAsync(_userId);

            _storage.Verify(x => x.DeleteAsync("b.jpg", It.IsAny<CancellationToken>()), Times.Once);
            _storage.Verify(x => x.DeleteOwnerAsync(_userId, It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task DeleteAccount_XoaThuMucNguoiDungLoi_VanThanhCong()
        {
            _deletion.Setup(x => x.GetStoredFileNamesAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync([]);
            _deletion.Setup(x => x.DeleteUserAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync(true);
            _storage.Setup(x => x.DeleteOwnerAsync(_userId, It.IsAny<CancellationToken>())).ThrowsAsync(new IOException("khoá thư mục"));

            await _service.DeleteAccountAsync(_userId);

            _uow.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact]
        public async Task DeleteAccount_LoiGiuaChung_RollbackVaKhongXoaTep()
        {
            _deletion.Setup(x => x.GetStoredFileNamesAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync(["tin.jpg"]);
            _deletion.Setup(x => x.DeleteUserAsync(_userId, It.IsAny<CancellationToken>())).ThrowsAsync(new InvalidOperationException("db"));

            await Assert.ThrowsAsync<InvalidOperationException>(() => _service.DeleteAccountAsync(_userId));

            _uow.Verify(x => x.RollbackTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
            _uow.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
            _storage.Verify(x => x.DeleteAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
            _storage.Verify(x => x.DeleteOwnerAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact]
        public async Task DeleteAccount_KhongCoTaiKhoan_Nem1003_KhongMoTransaction()
        {
            _users.Setup(x => x.FindByIdAsync(It.IsAny<Guid>())).ReturnsAsync((UserEntity?)null);

            var ex = await Assert.ThrowsAsync<AuthException>(() => _service.DeleteAccountAsync(Guid.NewGuid()));

            Assert.Equal(ErrorCode.AccountNotFound, ex.ErrorCode);
            _uow.Verify(x => x.BeginTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
            _deletion.Verify(x => x.DeleteUserAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Theory]
        [InlineData(false, true)]
        [InlineData(true, false)]
        public async Task DeleteAccount_DongNguoiDungDaMatGiuaChung_Rollback1003(bool detached, bool deleted)
        {
            _deletion.Setup(x => x.GetStoredFileNamesAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync([]);
            _deletion.Setup(x => x.DetachMembersAsync(_userId, _now, It.IsAny<CancellationToken>())).ReturnsAsync(detached);
            _deletion.Setup(x => x.DeleteUserAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync(deleted);

            var ex = await Assert.ThrowsAsync<AuthException>(() => _service.DeleteAccountAsync(_userId));

            Assert.Equal(ErrorCode.AccountNotFound, ex.ErrorCode);
            _uow.Verify(x => x.RollbackTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
        }

        // ---------- Quỹ ----------

        [Fact]
        public async Task CoQuyMotMinh_KhoaQuyTruocKhiDoc_DonAnhQuySauCommit()
        {
            Guid fund1 = Guid.NewGuid(), fund2 = Guid.NewGuid();
            var order = new List<string>();
            _uow.Setup(x => x.BeginTransactionAsync(It.IsAny<CancellationToken>())).Callback(() => order.Add("begin")).Returns(Task.CompletedTask);
            _deletion.Setup(x => x.LockOwnedFundsAsync(_userId, It.IsAny<CancellationToken>()))
                .Callback(() => order.Add("lock")).ReturnsAsync([fund1, fund2]);
            _deletion.Setup(x => x.HasOwnedFundWithOtherAccountsAsync(_userId, It.IsAny<CancellationToken>()))
                .Callback(() => order.Add("check")).ReturnsAsync(false);
            _deletion.Setup(x => x.GetStoredFileNamesAsync(_userId, It.IsAny<CancellationToken>()))
                .Callback(() => order.Add("files")).ReturnsAsync(["a.jpg"]);
            _deletion.Setup(x => x.DeleteUserAsync(_userId, It.IsAny<CancellationToken>()))
                .Callback(() => order.Add("delete")).ReturnsAsync(true);
            _uow.Setup(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>())).Callback(() => order.Add("commit")).Returns(Task.CompletedTask);
            _storage.Setup(x => x.DeleteAsync("a.jpg", It.IsAny<CancellationToken>())).Callback(() => order.Add("file")).Returns(Task.CompletedTask);
            _storage.Setup(x => x.DeleteOwnerAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
                .Callback<Guid, CancellationToken>((id, _) => order.Add(id == _userId ? "user" : id == fund1 ? "fund1" : "fund2"))
                .Returns(Task.CompletedTask);

            await _service.DeleteAccountAsync(_userId);

            Assert.Equal(["begin", "lock", "check", "files", "delete", "commit", "file", "user", "fund1", "fund2"], order);
        }

        [Fact]
        public async Task LaChuQuyCoNguoiKhac_3138_RollbackVaKhongXoaGi()
        {
            _deletion.Setup(x => x.LockOwnedFundsAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync([Guid.NewGuid()]);
            _deletion.Setup(x => x.HasOwnedFundWithOtherAccountsAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync(true);

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _service.DeleteAccountAsync(_userId));

            Assert.Equal(ErrorCode.FundOwnershipTransferRequired, ex.ErrorCode);
            Assert.Equal(System.Net.HttpStatusCode.Conflict, ex.StatusCode);
            _uow.Verify(x => x.RollbackTransactionAsync(It.IsAny<CancellationToken>()), Times.Once);
            _uow.Verify(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>()), Times.Never);
            _deletion.Verify(x => x.DetachMembersAsync(It.IsAny<Guid>(), It.IsAny<DateTime>(), It.IsAny<CancellationToken>()), Times.Never);
            _deletion.Verify(x => x.DeleteOwnedFundsAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
            _deletion.Verify(x => x.DeleteUserAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()), Times.Never);
            _storage.VerifyNoOtherCalls();
        }

        [Fact]
        public async Task DonAnhMotQuyLoi_VanDonQuyConLai_VaThanhCong()
        {
            Guid fund1 = Guid.NewGuid(), fund2 = Guid.NewGuid();
            _deletion.Setup(x => x.LockOwnedFundsAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync([fund1, fund2]);
            _deletion.Setup(x => x.GetStoredFileNamesAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync([]);
            _deletion.Setup(x => x.DeleteUserAsync(_userId, It.IsAny<CancellationToken>())).ReturnsAsync(true);
            _storage.Setup(x => x.DeleteOwnerAsync(fund1, It.IsAny<CancellationToken>())).ThrowsAsync(new IOException("khoá thư mục"));

            await _service.DeleteAccountAsync(_userId);

            _storage.Verify(x => x.DeleteOwnerAsync(fund2, It.IsAny<CancellationToken>()), Times.Once);
        }
    }
}
