using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using Project.SoQuy.Cache.Enums;
using Project.SoQuy.Cache.Options;
using Project.SoQuy.Cache.Providers;
using Project.SoQuy.Cache.Services;
using Xunit;

namespace Project.SoQuy.Cache.Tests.Services
{
    /// <summary>
    /// NHOM 1 — CacheService định tuyến provider theo CacheType (AC 3.1). TC-01..TC-07.
    /// Mock <see cref="ICacheProvider"/> (đã định tuyến) — không phụ thuộc Memory/Redis thật.
    /// </summary>
    public class CacheServiceTests
    {
        private const string LogicalKey = "test-key";
        private const string FullKey = "soquy:test";

        private static CacheOption BuildOption(
            string logicalKey = LogicalKey,
            string keyName = "test",
            int expiryTime = 300,
            CacheType type = CacheType.Redis)
        {
            return new CacheOption
            {
                KeyPrefix = "soquy:",
                CacheKeys = new Dictionary<string, CacheKey>
                {
                    [logicalKey] = new CacheKey
                    {
                        KeyName = keyName,
                        ExpiryTime = expiryTime,
                        CacheType = type
                    }
                }
            };
        }

        private static CacheService CreateService(
            CacheOption option,
            Mock<ICacheProvider> memory,
            Mock<ICacheProvider> redis,
            Mock<ICacheProvider> layered)
        {
            return new CacheService(
                Microsoft.Extensions.Options.Options.Create(option),
                memory.Object,
                redis.Object,
                layered.Object,
                NullLogger<CacheService>.Instance);
        }

        [Fact] // TC-01
        public async Task GetAsync_CacheTypeMemory_RoutesToMemoryProvider()
        {
            var option = BuildOption(type: CacheType.Memory);
            var mockMem = new Mock<ICacheProvider>();
            var mockRed = new Mock<ICacheProvider>();
            var mockLay = new Mock<ICacheProvider>();
            mockMem.Setup(p => p.GetAsync<string>(FullKey, default)).ReturnsAsync("from-mem");
            var svc = CreateService(option, mockMem, mockRed, mockLay);

            var result = await svc.GetAsync<string>(LogicalKey);

            Assert.Equal("from-mem", result);
            mockMem.Verify(p => p.GetAsync<string>(FullKey, default), Times.Once);
            mockRed.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
            mockLay.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact] // TC-02
        public async Task GetAsync_CacheTypeRedis_RoutesToRedisProvider()
        {
            var option = BuildOption(type: CacheType.Redis);
            var mockMem = new Mock<ICacheProvider>();
            var mockRed = new Mock<ICacheProvider>();
            var mockLay = new Mock<ICacheProvider>();
            mockRed.Setup(p => p.GetAsync<string>(FullKey, default)).ReturnsAsync("from-redis");
            var svc = CreateService(option, mockMem, mockRed, mockLay);

            var result = await svc.GetAsync<string>(LogicalKey);

            Assert.Equal("from-redis", result);
            mockRed.Verify(p => p.GetAsync<string>(FullKey, default), Times.Once);
            mockMem.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
            mockLay.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact] // TC-03
        public async Task GetAsync_CacheTypeBoth_RoutesToLayeredProvider()
        {
            var option = BuildOption(type: CacheType.Both);
            var mockMem = new Mock<ICacheProvider>();
            var mockRed = new Mock<ICacheProvider>();
            var mockLay = new Mock<ICacheProvider>();
            mockLay.Setup(p => p.GetAsync<string>(FullKey, default)).ReturnsAsync("from-layered");
            var svc = CreateService(option, mockMem, mockRed, mockLay);

            var result = await svc.GetAsync<string>(LogicalKey);

            Assert.Equal("from-layered", result);
            mockLay.Verify(p => p.GetAsync<string>(FullKey, default), Times.Once);
            mockMem.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
            mockRed.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact] // TC-04
        public async Task GetAsync_InvalidCacheType_ThrowsArgumentOutOfRange()
        {
            var option = new CacheOption
            {
                KeyPrefix = "soquy:",
                CacheKeys = new Dictionary<string, CacheKey>
                {
                    [LogicalKey] = new CacheKey { KeyName = "test", ExpiryTime = 300, CacheType = (CacheType)99 }
                }
            };
            var mockMem = new Mock<ICacheProvider>();
            var mockRed = new Mock<ICacheProvider>();
            var mockLay = new Mock<ICacheProvider>();
            var svc = CreateService(option, mockMem, mockRed, mockLay);

            await Assert.ThrowsAsync<ArgumentOutOfRangeException>(() => svc.GetAsync<string>(LogicalKey));

            mockMem.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
            mockRed.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
            mockLay.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Theory] // TC-05
        [InlineData(null)]
        [InlineData("")]
        public async Task GetAsync_NullOrEmptyKey_ThrowsArgumentNull(string? key)
        {
            var option = BuildOption();
            var mockMem = new Mock<ICacheProvider>();
            var mockRed = new Mock<ICacheProvider>();
            var mockLay = new Mock<ICacheProvider>();
            var svc = CreateService(option, mockMem, mockRed, mockLay);

            await Assert.ThrowsAsync<ArgumentNullException>(() => svc.GetAsync<string>(key!));

            mockRed.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact] // TC-06
        public async Task GetAsync_UnconfiguredKey_ThrowsInvalidOperation()
        {
            var option = BuildOption(logicalKey: LogicalKey);
            var mockMem = new Mock<ICacheProvider>();
            var mockRed = new Mock<ICacheProvider>();
            var mockLay = new Mock<ICacheProvider>();
            var svc = CreateService(option, mockMem, mockRed, mockLay);

            var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => svc.GetAsync<string>("ghost-key"));
            Assert.Contains("ghost-key", ex.Message);

            mockRed.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact] // TC-07
        public async Task GetAsync_CancelledToken_ThrowsOperationCanceled_ProviderNotCalled()
        {
            using var cts = new CancellationTokenSource();
            cts.Cancel();
            var option = BuildOption(type: CacheType.Redis);
            var mockMem = new Mock<ICacheProvider>();
            var mockRed = new Mock<ICacheProvider>();
            var mockLay = new Mock<ICacheProvider>();
            var svc = CreateService(option, mockMem, mockRed, mockLay);

            await Assert.ThrowsAsync<OperationCanceledException>(
                () => svc.GetAsync<string>(LogicalKey, cancellationToken: cts.Token));

            mockRed.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }
    }
}
