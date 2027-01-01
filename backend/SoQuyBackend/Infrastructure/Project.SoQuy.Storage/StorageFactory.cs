using Microsoft.Extensions.DependencyInjection;
using Project.SoQuy.Domain.Storage;

namespace Project.SoQuy.Storage
{
    public static class StorageFactory
    {
        public static IServiceCollection AddStorageFactory(this IServiceCollection services)
        {
            services.AddScoped<IFileStorage, LocalFileStorage>();
            return services;
        }
    }
}
