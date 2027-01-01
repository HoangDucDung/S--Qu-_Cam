using System.Reflection;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Project.SoQuy.Cache.Providers;
using Xunit;

namespace Project.SoQuy.Cache.Tests.Providers
{
    /// <summary>NHOM 2 — MemoryCacheProvider (AC 3.2). TC-10..TC-15.</summary>
    public class MemoryCacheProviderTests
    {
        private static MemoryCacheProvider CreateProvider(Mock<IMemoryCache> memory) =>
            new(memory.Object, NullLogger<MemoryCacheProvider>.Instance);

        [Fact] // TC-10
        public async Task SetAsync_WritesObjectWithTtl()
        {
            var mockEntry = new Mock<ICacheEntry>();
            var mockMemory = new Mock<IMemoryCache>();
            mockMemory.Setup(m => m.CreateEntry("soquy:test")).Returns(mockEntry.Object);
            var prov = CreateProvider(mockMemory);
            var ttl = TimeSpan.FromSeconds(300);

            await prov.SetAsync<string>("soquy:test", "hello", ttl);

            mockMemory.Verify(m => m.CreateEntry("soquy:test"), Times.Once);
            mockEntry.VerifySet(e => e.AbsoluteExpirationRelativeToNow = ttl);
            mockEntry.VerifySet(e => e.Value = "hello");
        }

        [Fact] // TC-11
        public async Task GetAsync_Hit_ReturnsObject()
        {
            var mockMemory = new Mock<IMemoryCache>();
            object? outVal = "cached-value";
            mockMemory.Setup(m => m.TryGetValue("soquy:test", out outVal)).Returns(true);
            var prov = CreateProvider(mockMemory);

            var result = await prov.GetAsync<string>("soquy:test");

            Assert.Equal("cached-value", result);
        }

        [Fact] // TC-12
        public async Task GetAsync_Miss_ReturnsDefault()
        {
            var mockMemory = new Mock<IMemoryCache>();
            object? outVal = null;
            mockMemory.Setup(m => m.TryGetValue(It.IsAny<object>(), out outVal)).Returns(false);
            var prov = CreateProvider(mockMemory);

            var result = await prov.GetAsync<string>("soquy:test");

            Assert.Null(result);
        }

        [Fact] // TC-13
        public async Task RemoveAsync_CallsRemove_Idempotent()
        {
            var mockMemory = new Mock<IMemoryCache>();
            var prov = CreateProvider(mockMemory);

            await prov.RemoveAsync("soquy:test");
            await prov.RemoveAsync("soquy:test");

            mockMemory.Verify(m => m.Remove("soquy:test"), Times.Exactly(2));
        }

        [Fact] // TC-14
        public async Task ExistsAsync_HitTrue_MissFalse()
        {
            var mockMemory = new Mock<IMemoryCache>();
            object? hitVal = "data";
            mockMemory.Setup(m => m.TryGetValue("soquy:hit", out hitVal)).Returns(true);
            object? missVal = null;
            mockMemory.Setup(m => m.TryGetValue("soquy:miss", out missVal)).Returns(false);
            var prov = CreateProvider(mockMemory);

            Assert.True(await prov.ExistsAsync("soquy:hit"));
            Assert.False(await prov.ExistsAsync("soquy:miss"));
        }

        [Fact] // TC-15
        public async Task Ctor_DoesNotDependOnDistributedCache()
        {
            var ctor = typeof(MemoryCacheProvider)
                .GetConstructors(BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance)
                .First();
            var paramTypes = ctor.GetParameters().Select(p => p.ParameterType).ToList();

            Assert.DoesNotContain(typeof(IDistributedCache), paramTypes);

            // Runtime: mọi method chạy được với chỉ IMemoryCache.
            var mockMemory = new Mock<IMemoryCache>();
            var mockEntry = new Mock<ICacheEntry>();
            mockMemory.Setup(m => m.CreateEntry(It.IsAny<object>())).Returns(mockEntry.Object);
            object? outVal = null;
            mockMemory.Setup(m => m.TryGetValue(It.IsAny<object>(), out outVal)).Returns(false);
            var prov = CreateProvider(mockMemory);

            await prov.SetAsync<string>("k", "v", TimeSpan.FromSeconds(1));
            await prov.GetAsync<string>("k");
            await prov.RemoveAsync("k");
            await prov.ExistsAsync("k");
        }
    }
}
