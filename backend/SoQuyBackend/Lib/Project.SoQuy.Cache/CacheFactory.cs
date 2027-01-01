using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Cache.Constants;
using Project.SoQuy.Cache.Options;
using Project.SoQuy.Cache.Providers;
using Project.SoQuy.Cache.Services;
using System.Text;

namespace Project.SoQuy.Cache
{
    /// <summary>
    /// Extension đăng ký toàn bộ hạ tầng cache (options, IMemoryCache, Redis, provider, service) vào DI.
    /// </summary>
    public static class CacheFactory
    {
        /// <summary>
        /// Đăng ký cache strategy: bind <see cref="CacheOption"/>, <see cref="Microsoft.Extensions.Caching.Memory.IMemoryCache"/>,
        /// Redis (<see cref="Microsoft.Extensions.Caching.Distributed.IDistributedCache"/>), 3 provider và <see cref="ICacheService"/>.
        /// </summary>
        /// <param name="services">Service collection.</param>
        /// <param name="configuration">Cấu hình ứng dụng (section <c>CacheOptions</c>).</param>
        public static IServiceCollection AddCacheFactory(this IServiceCollection services, IConfiguration configuration)
        {
            var section = configuration.GetSection("CacheOptions");

            // Bind options (idempotent với GetRedisOptions ở Host.Base — cùng section).
            services.Configure<CacheOption>(section);

            // IMemoryCache — L1.
            services.AddMemoryCache();

            // IDistributedCache (Redis) — L2. Build connection string từ RedisCacheOption,
            // KHÔNG set InstanceName để tránh double-prefix với CacheOption.KeyPrefix.
            var redisOption = section.Get<CacheOption>()?.RedisCacheOption ?? new RedisCacheOption();

            var redisConnection = BuildRedisConnectionString(redisOption);

            services.AddStackExchangeRedisCache(o =>
            {
                o.Configuration = redisConnection;
            });

            // Provider concrete (một instance mỗi loại) + keyed ICacheProvider trỏ vào chúng.
            services.AddSingleton<MemoryCacheProvider>();
            services.AddSingleton<RedisCacheProvider>();
            services.AddSingleton<LayeredCacheProvider>();

            services.AddKeyedSingleton<ICacheProvider>(CacheProviderKeys.L1, (sp, _) => sp.GetRequiredService<MemoryCacheProvider>());
            services.AddKeyedSingleton<ICacheProvider>(CacheProviderKeys.L2, (sp, _) => sp.GetRequiredService<RedisCacheProvider>());
            services.AddKeyedSingleton<ICacheProvider>(CacheProviderKeys.Layered, (sp, _) => sp.GetRequiredService<LayeredCacheProvider>());

            services.AddSingleton<ICacheService, CacheService>();

            return services;
        }

        /// <summary>
        /// Build chuỗi <c>Configuration</c> của StackExchange từ <see cref="RedisCacheOption"/>:
        /// <c>host:port,user=...,password=...,ssl=true</c> (chỉ thêm phần có giá trị).
        /// </summary>
        private static string BuildRedisConnectionString(RedisCacheOption option)
        {
            var builder = new StringBuilder(option.Url);

            if (!string.IsNullOrWhiteSpace(option.UserName))
                builder.Append(",user=").Append(option.UserName);

            if (!string.IsNullOrWhiteSpace(option.Password))
                builder.Append(",password=").Append(option.Password);

            if (option.UseSsl)
                builder.Append(",ssl=true");

            return builder.ToString();
        }
    }
}
