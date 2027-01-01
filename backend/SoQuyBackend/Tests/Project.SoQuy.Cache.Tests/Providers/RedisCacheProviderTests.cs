using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Project.SoQuy.Cache.Providers;
using Project.SoQuy.Cache.Tests.TestSupport;
using Xunit;

namespace Project.SoQuy.Cache.Tests.Providers
{
    /// <summary>NHOM 3 — RedisCacheProvider (AC 3.3). TC-20..TC-27.</summary>
    public class RedisCacheProviderTests
    {
        private static RedisCacheProvider CreateProvider(Mock<IDistributedCache> redis, ILogger<RedisCacheProvider>? logger = null) =>
            new(redis.Object, logger ?? NullLogger<RedisCacheProvider>.Instance);

        [Fact] // TC-20
        public async Task SetAsync_SerializesJsonWithTtl()
        {
            var mockRedis = new Mock<IDistributedCache>();
            mockRedis.Setup(r => r.SetAsync(
                    It.IsAny<string>(), It.IsAny<byte[]>(),
                    It.IsAny<DistributedCacheEntryOptions>(), It.IsAny<CancellationToken>()))
                .Returns(Task.CompletedTask);
            var prov = CreateProvider(mockRedis);
            var val = new TestObj("hello");
            var json = JsonSerializer.Serialize(val);
            var ttl = TimeSpan.FromSeconds(300);

            await prov.SetAsync("soquy:test", val, ttl);

            mockRedis.Verify(r => r.SetAsync(
                "soquy:test",
                It.Is<byte[]>(b => Encoding.UTF8.GetString(b) == json),
                It.Is<DistributedCacheEntryOptions>(o => o.AbsoluteExpirationRelativeToNow == ttl),
                It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact] // TC-21
        public async Task GetAsync_Hit_DeserializesJson()
        {
            var expected = new TestObj("world");
            var bytes = Encoding.UTF8.GetBytes(JsonSerializer.Serialize(expected));
            var mockRedis = new Mock<IDistributedCache>();
            mockRedis.Setup(r => r.GetAsync("soquy:test", It.IsAny<CancellationToken>())).ReturnsAsync(bytes);
            var prov = CreateProvider(mockRedis);

            var result = await prov.GetAsync<TestObj>("soquy:test");

            Assert.NotNull(result);
            Assert.Equal("world", result!.Name);
        }

        [Fact] // TC-22
        public async Task GetAsync_Miss_ReturnsDefault()
        {
            var mockRedis = new Mock<IDistributedCache>();
            mockRedis.Setup(r => r.GetAsync("soquy:test", It.IsAny<CancellationToken>())).ReturnsAsync((byte[]?)null);
            var prov = CreateProvider(mockRedis);

            var result = await prov.GetAsync<TestObj>("soquy:test");

            Assert.Null(result);
        }

        [Fact] // TC-23
        public async Task GetAsync_CorruptJson_LogsWarningReturnsDefault()
        {
            var corrupt = Encoding.UTF8.GetBytes("NOT_VALID_JSON{{{");
            var mockRedis = new Mock<IDistributedCache>();
            mockRedis.Setup(r => r.GetAsync("soquy:test", It.IsAny<CancellationToken>())).ReturnsAsync(corrupt);
            var mockLogger = new Mock<ILogger<RedisCacheProvider>>();
            var prov = CreateProvider(mockRedis, mockLogger.Object);

            var result = await prov.GetAsync<TestObj>("soquy:test");

            Assert.Null(result);
            mockLogger.Verify(
                l => l.Log(LogLevel.Warning, It.IsAny<EventId>(),
                    It.IsAny<It.IsAnyType>(), It.IsAny<Exception?>(),
                    It.IsAny<Func<It.IsAnyType, Exception?, string>>()),
                Times.AtLeastOnce);
        }

        [Fact] // TC-24
        public async Task RemoveAsync_CallsRemove()
        {
            var mockRedis = new Mock<IDistributedCache>();
            mockRedis.Setup(r => r.RemoveAsync("soquy:test", It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
            var prov = CreateProvider(mockRedis);

            await prov.RemoveAsync("soquy:test");

            mockRedis.Verify(r => r.RemoveAsync("soquy:test", It.IsAny<CancellationToken>()), Times.Once);
        }

        [Fact] // TC-25
        public async Task ExistsAsync_HitTrue_MissFalse()
        {
            var mockRedis = new Mock<IDistributedCache>();
            mockRedis.Setup(r => r.GetAsync("soquy:hit", It.IsAny<CancellationToken>()))
                .ReturnsAsync(Encoding.UTF8.GetBytes("x"));
            mockRedis.Setup(r => r.GetAsync("soquy:miss", It.IsAny<CancellationToken>()))
                .ReturnsAsync((byte[]?)null);
            var prov = CreateProvider(mockRedis);

            Assert.True(await prov.ExistsAsync("soquy:hit"));
            Assert.False(await prov.ExistsAsync("soquy:miss"));
        }

        [Fact] // TC-26a
        public async Task GetAsync_RedisException_ReturnsDefault()
        {
            var mockRedis = new Mock<IDistributedCache>();
            mockRedis.Setup(r => r.GetAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(new Exception("Redis down (simulated)"));
            var prov = CreateProvider(mockRedis);

            var result = await prov.GetAsync<TestObj>("soquy:test");

            Assert.Null(result);
        }

        [Fact] // TC-26b
        public async Task SetAsync_RedisException_NoThrow()
        {
            var mockRedis = new Mock<IDistributedCache>();
            mockRedis.Setup(r => r.SetAsync(
                    It.IsAny<string>(), It.IsAny<byte[]>(),
                    It.IsAny<DistributedCacheEntryOptions>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(new Exception("Redis down (simulated)"));
            var prov = CreateProvider(mockRedis);

            await prov.SetAsync("soquy:test", new TestObj("v"), TimeSpan.FromSeconds(300));
        }

        [Fact] // TC-26c
        public async Task RemoveAsync_RedisException_NoThrow()
        {
            var mockRedis = new Mock<IDistributedCache>();
            mockRedis.Setup(r => r.RemoveAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(new Exception("Redis down (simulated)"));
            var prov = CreateProvider(mockRedis);

            await prov.RemoveAsync("soquy:test");
        }

        [Fact] // TC-26d
        public async Task ExistsAsync_RedisException_ReturnsFalse()
        {
            var mockRedis = new Mock<IDistributedCache>();
            mockRedis.Setup(r => r.GetAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
                .ThrowsAsync(new Exception("Redis down (simulated)"));
            var prov = CreateProvider(mockRedis);

            Assert.False(await prov.ExistsAsync("soquy:test"));
        }

        [Fact] // TC-27
        public async Task CancelledToken_RethrowsOperationCanceled()
        {
            using var cts = new CancellationTokenSource();
            cts.Cancel();
            var mockRedis = new Mock<IDistributedCache>();
            var prov = CreateProvider(mockRedis);

            await Assert.ThrowsAsync<OperationCanceledException>(() => prov.GetAsync<string>("soquy:test", cts.Token));
            await Assert.ThrowsAsync<OperationCanceledException>(() => prov.SetAsync("soquy:test", "v", TimeSpan.FromSeconds(300), cts.Token));
            await Assert.ThrowsAsync<OperationCanceledException>(() => prov.RemoveAsync("soquy:test", cts.Token));
            await Assert.ThrowsAsync<OperationCanceledException>(() => prov.ExistsAsync("soquy:test", cts.Token));
        }
    }
}
