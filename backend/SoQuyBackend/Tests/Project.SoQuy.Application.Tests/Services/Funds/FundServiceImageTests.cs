using Moq;
using Project.SoQuy.Application.Contract.DTOs.Funds;
using Project.SoQuy.Application.Tests.TestSupport;
using Project.SoQuy.Domain.Entities.Funds;
using Project.SoQuy.Domain.Models.Funds;
using Project.SoQuy.Domain.Share.Enums.Funds;
using Project.SoQuy.Domain.Share.Enums.Storage;
using Project.SoQuy.Libs.Constants.ErrorCode;
using Project.SoQuy.Libs.Exceptions;

namespace Project.SoQuy.Application.Tests.Services.Funds
{
    /// <summary>
    /// PUT và DELETE /Funds/{fundId}/image: kiểm quyền và tệp trước khi ghi, tệp cũ chỉ xóa sau khi lưu, lỗi thì dọn tệp mới
    /// </summary>
    public class FundServiceImageTests
    {
        private const string NewKey = "funds/f/new.jpg";
        private const string OldKey = "funds/f/old.jpg";

        private readonly FundServiceFixture _f = new();

        public FundServiceImageTests()
        {
            _f.Storage.Setup(x => x.SaveAsync(It.IsAny<StorageArea>(), It.IsAny<Guid>(), It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .Callback(() => _f.Calls.Add("save")).ReturnsAsync(NewKey);
            _f.Storage.Setup(x => x.DeleteAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .Callback<string, CancellationToken>((key, _) => _f.Calls.Add($"delete:{key}")).Returns(Task.CompletedTask);
        }

        private static FundImageUploadDto File(byte[] bytes, long? size = null) =>
            new() { FileName = "quy.jpg", SizeBytes = size ?? bytes.Length, Content = new MemoryStream(bytes) };

        private void AssertNoFileWritten() =>
            _f.Storage.Verify(x => x.SaveAsync(It.IsAny<StorageArea>(), It.IsAny<Guid>(), It.IsAny<Stream>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);

        [Fact]
        public async Task DatAnh_LuuTheoMaQuy_KhongGiuKhoaKhiGhiTep()
        {
            var dto = await _f.Service.SetImageAsync(_f.Owner.Id, _f.Fund.Id, File(ImageBytes.Jpeg));

            Assert.Equal($"/media/{NewKey}", dto.ImageUrl);
            Assert.Equal(["member", "save", "begin", "lock", "member", "commit"], _f.Calls);
            _f.Storage.Verify(x => x.SaveAsync(StorageArea.Funds, _f.Fund.Id, It.IsAny<Stream>(), "image/jpeg", It.IsAny<CancellationToken>()), Times.Once);
            var log = Assert.Single(_f.Logs);
            Assert.Equal(FundAuditAction.Updated, log.Action);
            Assert.Equal([new FundChange("image", null, "set")], log.Changes);
        }

        [Fact]
        public async Task ThayAnh_XoaTepCuSauCommit_VanCoNhatKy()
        {
            _f.Fund.ImageStoredFileName = OldKey;

            await _f.Service.SetImageAsync(_f.Owner.Id, _f.Fund.Id, File(ImageBytes.Png));

            Assert.Equal(["commit", $"delete:{OldKey}"], _f.Calls[^2..]);
            Assert.Equal([new FundChange("image", "set", "set")], Assert.Single(_f.Logs).Changes);
        }

        [Fact]
        public async Task AnhTu5Den10MB_DuocNhan()
        {
            await _f.Service.SetImageAsync(_f.Owner.Id, _f.Fund.Id, File(ImageBytes.Webp, 10 * 1024 * 1024));

            Assert.Equal(NewKey, _f.Fund.ImageStoredFileName);
        }

        public static TheoryData<byte[], long?, int> InvalidFiles => new()
        {
            { [], null, ErrorCode.ImageEmpty },
            { ImageBytes.FakeJpg, null, ErrorCode.ImageInvalidFormat },
            { ImageBytes.Jpeg, 10 * 1024 * 1024 + 1, ErrorCode.ImageTooLarge }
        };

        [Theory]
        [MemberData(nameof(InvalidFiles))]
        public async Task TepKhongHopLe_KhongGhiTep_GiuAnhCu(byte[] bytes, long? size, int errorCode)
        {
            _f.Fund.ImageStoredFileName = OldKey;

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _f.Service.SetImageAsync(_f.Owner.Id, _f.Fund.Id, File(bytes, size)));

            Assert.Equal(errorCode, ex.ErrorCode);
            Assert.Equal(OldKey, _f.Fund.ImageStoredFileName);
            AssertNoFileWritten();
            _f.AssertNothingSaved();
        }

        [Fact]
        public async Task ThanhVienVaNguoiNgoai_BiChanTruocKhiGhiTep()
        {
            var member = await Assert.ThrowsAsync<BusinessException>(() => _f.Service.SetImageAsync(_f.MemberUserId, _f.Fund.Id, File(ImageBytes.Jpeg)));
            var stranger = await Assert.ThrowsAsync<BusinessException>(() => _f.Service.SetImageAsync(Guid.NewGuid(), _f.Fund.Id, File(ImageBytes.Jpeg)));

            Assert.Equal(ErrorCode.FundOwnerRequired, member.ErrorCode);
            Assert.Equal(ErrorCode.FundNotFound, stranger.ErrorCode);
            AssertNoFileWritten();
            _f.AssertNothingSaved();
        }

        [Fact]
        public async Task LuuLoi_Rollback_DonTepMoi_GiuTepCu()
        {
            _f.Fund.ImageStoredFileName = OldKey;
            _f.UnitOfWork.Setup(x => x.CommitTransactionAsync(It.IsAny<CancellationToken>())).ThrowsAsync(new InvalidOperationException("db"));

            await Assert.ThrowsAsync<InvalidOperationException>(() => _f.Service.SetImageAsync(_f.Owner.Id, _f.Fund.Id, File(ImageBytes.Jpeg)));

            Assert.Equal(["rollback", $"delete:{NewKey}"], _f.Calls[^2..]);
            Assert.DoesNotContain($"delete:{OldKey}", _f.Calls);
        }

        [Fact]
        public async Task QuyVuaBiXoaTrongLucGhiTep_3132_DonTepMoi()
        {
            _f.Funds.Setup(x => x.GetForUpdateAsync(_f.Fund.Id, It.IsAny<CancellationToken>())).ReturnsAsync((FundEntity?)null);

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _f.Service.SetImageAsync(_f.Owner.Id, _f.Fund.Id, File(ImageBytes.Jpeg)));

            Assert.Equal(ErrorCode.FundNotFound, ex.ErrorCode);
            Assert.Equal($"delete:{NewKey}", _f.Calls[^1]);
            _f.AssertNothingSaved();
        }

        [Fact]
        public async Task XoaTepCuLoi_VanThanhCong()
        {
            _f.Fund.ImageStoredFileName = OldKey;
            _f.Storage.Setup(x => x.DeleteAsync(OldKey, It.IsAny<CancellationToken>())).ThrowsAsync(new IOException("khoá tệp"));

            var dto = await _f.Service.SetImageAsync(_f.Owner.Id, _f.Fund.Id, File(ImageBytes.Jpeg));

            Assert.Equal($"/media/{NewKey}", dto.ImageUrl);
        }

        [Fact]
        public async Task GoAnh_LuuRoiMoiXoaTep()
        {
            _f.Fund.ImageStoredFileName = OldKey;

            var dto = await _f.Service.RemoveImageAsync(_f.Owner.Id, _f.Fund.Id);

            Assert.Null(dto.ImageUrl);
            Assert.Equal(["begin", "lock", "member", "commit", $"delete:{OldKey}"], _f.Calls);
            Assert.Equal([new FundChange("image", "set", null)], Assert.Single(_f.Logs).Changes);
        }

        [Fact]
        public async Task GoAnh_KhiKhongCoAnh_200_KhongNhatKy()
        {
            Assert.Null((await _f.Service.RemoveImageAsync(_f.Owner.Id, _f.Fund.Id)).ImageUrl);

            Assert.Empty(_f.Logs);
            _f.Storage.Verify(x => x.DeleteAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact]
        public async Task GoAnh_ThanhVien_3133_Rollback_GiuAnh()
        {
            _f.Fund.ImageStoredFileName = OldKey;

            var ex = await Assert.ThrowsAsync<BusinessException>(() => _f.Service.RemoveImageAsync(_f.MemberUserId, _f.Fund.Id));

            Assert.Equal(ErrorCode.FundOwnerRequired, ex.ErrorCode);
            Assert.Equal(["begin", "lock", "member", "rollback"], _f.Calls);
            _f.AssertNothingSaved();
        }
    }
}
