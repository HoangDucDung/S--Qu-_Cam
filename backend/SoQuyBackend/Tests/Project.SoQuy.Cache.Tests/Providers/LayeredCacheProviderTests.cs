using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Project.SoQuy.Cache.Providers;
using Xunit;

namespace Project.SoQuy.Cache.Tests.Providers
{
    /// <summary>NHOM 4 — LayeredCacheProvider Composite L1+L2 (AC 3.4). TC-30..TC-38.</summary>
    public class LayeredCacheProviderTests
    {
        private const string FullKey = "soquy:test";

        private static LayeredCacheProvider CreateProvider(Mock<ICacheProvider> l1, Mock<ICacheProvider> l2) =>
            new(l1.Object, l2.Object, NullLogger<LayeredCacheProvider>.Instance);

        [Fact] // TC-30
        public async Task GetAsync_L1Hit_ReturnsL1_L2NotCalled()
        {
            var mockL1 = new Mock<ICacheProvider>();
            var mockL2 = new Mock<ICacheProvider>();
            mockL1.Setup(p => p.GetAsync<string>(FullKey, default)).ReturnsAsync("from-memory");
            var prov = CreateProvider(mockL1, mockL2);

            var result = await prov.GetAsync<string>(FullKey);

            Assert.Equal("from-memory", result);
            mockL1.Verify(p => p.GetAsync<string>(FullKey, default), Times.Once);
            mockL2.Verify(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact] // TC-31
        public async Task GetAsync_L1MissL2Hit_BackfillsL1_ReturnsL2()
        {
            var mockL1 = new Mock<ICacheProvider>();
            var mockL2 = new Mock<ICacheProvider>();
            mockL1.Setup(p => p.GetAsync<string>(FullKey, default)).ReturnsAsync((string?)null);
            mockL2.Setup(p => p.GetAsync<string>(FullKey, default)).ReturnsAsync("from-redis");
            mockL1.Setup(p => p.SetAsync(It.IsAny<string>(), It.IsAny<string>(),
                It.IsAny<TimeSpan>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
            var prov = CreateProvider(mockL1, mockL2);

            var result = await prov.GetAsync<string>(FullKey);

            Assert.Equal("from-redis", result);
            mockL1.Verify(p => p.GetAsync<string>(FullKey, default), Times.Once);
            mockL2.Verify(p => p.GetAsync<string>(FullKey, default), Times.Once);
            mockL1.Verify(p => p.SetAsync(FullKey, "from-redis",
                It.IsAny<TimeSpan>(), It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact] // TC-32
        public async Task GetAsync_BothMiss_ReturnsDefault_NoBackfill()
        {
            var mockL1 = new Mock<ICacheProvider>();
            var mockL2 = new Mock<ICacheProvider>();
            mockL1.Setup(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync((string?)null);
            mockL2.Setup(p => p.GetAsync<string>(It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .ReturnsAsync((string?)null);
            var prov = CreateProvider(mockL1, mockL2);

            var result = await prov.GetAsync<string>(FullKey);

            Assert.Null(result);
            mockL1.Verify(p => p.SetAsync(It.IsAny<string>(), It.IsAny<string>(),
                It.IsAny<TimeSpan>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact] // TC-33
        public async Task SetAsync_WritesBothLayers()
        {
            var ttl = TimeSpan.FromSeconds(300);
            var mockL1 = new Mock<ICacheProvider>();
            var mockL2 = new Mock<ICacheProvider>();
            mockL1.Setup(p => p.SetAsync(FullKey, "hello", ttl, default)).Returns(Task.CompletedTask);
            mockL2.Setup(p => p.SetAsync(FullKey, "hello", ttl, default)).Returns(Task.CompletedTask);
            var prov = CreateProvider(mockL1, mockL2);

            await prov.SetAsync(FullKey, "hello", ttl);

            mockL1.Verify(p => p.SetAsync(FullKey, "hello", ttl, default), Times.Once);
            mockL2.Verify(p => p.SetAsync(FullKey, "hello", ttl, default), Times.Once);
        }

        [Fact] // TC-34
        public async Task RemoveAsync_RemovesBothLayers()
        {
            var mockL1 = new Mock<ICacheProvider>();
            var mockL2 = new Mock<ICacheProvider>();
            mockL1.Setup(p => p.RemoveAsync(FullKey, default)).Returns(Task.CompletedTask);
            mockL2.Setup(p => p.RemoveAsync(FullKey, default)).Returns(Task.CompletedTask);
            var prov = CreateProvider(mockL1, mockL2);

            await prov.RemoveAsync(FullKey);

            mockL1.Verify(p => p.RemoveAsync(FullKey, default), Times.Once);
            mockL2.Verify(p => p.RemoveAsync(FullKey, default), Times.Once);
        }

        [Fact] // TC-35
        public async Task ExistsAsync_L1True_ShortCircuits()
        {
            var mockL1 = new Mock<ICacheProvider>();
            var mockL2 = new Mock<ICacheProvider>();
            mockL1.Setup(p => p.ExistsAsync(FullKey, default)).ReturnsAsync(true);
            var prov = CreateProvider(mockL1, mockL2);

            Assert.True(await prov.ExistsAsync(FullKey));
            mockL2.Verify(p => p.ExistsAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
        }

        [Fact] // TC-36
        public async Task ExistsAsync_L1False_L2True_ReturnsTrue()
        {
            var mockL1 = new Mock<ICacheProvider>();
            var mockL2 = new Mock<ICacheProvider>();
            mockL1.Setup(p => p.ExistsAsync(FullKey, default)).ReturnsAsync(false);
            mockL2.Setup(p => p.ExistsAsync(FullKey, default)).ReturnsAsync(true);
            var prov = CreateProvider(mockL1, mockL2);

            Assert.True(await prov.ExistsAsync(FullKey));
            mockL1.Verify(p => p.ExistsAsync(FullKey, default), Times.Once);
            mockL2.Verify(p => p.ExistsAsync(FullKey, default), Times.Once);
        }

        [Fact] // TC-37
        public async Task ExistsAsync_BothFalse_ReturnsFalse()
        {
            var mockL1 = new Mock<ICacheProvider>();
            var mockL2 = new Mock<ICacheProvider>();
            mockL1.Setup(p => p.ExistsAsync(It.IsAny<string>(), It.IsAny<CancellationToken>())).ReturnsAsync(false);
            mockL2.Setup(p => p.ExistsAsync(It.IsAny<string>(), It.IsAny<CancellationToken>())).ReturnsAsync(false);
            var prov = CreateProvider(mockL1, mockL2);

            Assert.False(await prov.ExistsAsync(FullKey));
        }

        [Fact] // TC-38a
        public async Task SetAsync_L2NoOpGraceful_L1StillWritten()
        {
            var ttl = TimeSpan.FromSeconds(300);
            var mockL1 = new Mock<ICacheProvider>();
            var mockL2 = new Mock<ICacheProvider>();
            mockL2.Setup(p => p.SetAsync(It.IsAny<string>(), It.IsAny<string>(),
                It.IsAny<TimeSpan>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
            mockL1.Setup(p => p.SetAsync(It.IsAny<string>(), It.IsAny<string>(),
                It.IsAny<TimeSpan>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
            var prov = CreateProvider(mockL1, mockL2);

            await prov.SetAsync(FullKey, "hello", ttl);

            mockL1.Verify(p => p.SetAsync(FullKey, "hello", ttl, default), Times.Once);
        }

        [Fact] // TC-38b
        public async Task SetAsync_L2Throws_L1StillWritten_LayeredNoThrow()
        {
            var ttl = TimeSpan.FromSeconds(300);
            var mockL1 = new Mock<ICacheProvider>();
            var mockL2 = new Mock<ICacheProvider>();
            mockL2.Setup(p => p.SetAsync(It.IsAny<string>(), It.IsAny<string>(),
                It.IsAny<TimeSpan>(), It.IsAny<CancellationToken>())).ThrowsAsync(new Exception("L2 crash"));
            mockL1.Setup(p => p.SetAsync(It.IsAny<string>(), It.IsAny<string>(),
                It.IsAny<TimeSpan>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
            var prov = CreateProvider(mockL1, mockL2);

            await prov.SetAsync(FullKey, "hello", ttl);

            mockL1.Verify(p => p.SetAsync(FullKey, "hello", ttl, default), Times.Once);
        }
    }
}
