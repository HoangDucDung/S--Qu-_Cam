using Microsoft.EntityFrameworkCore;
using Project.SoQuy.Domain.Repositories.Base;
using Project.SoQuy.Infrastructure.MySql.Context;
using Project.SoQuy.Libs.DependencyInjection;
using System.Linq.Expressions;

namespace Project.SoQuy.Infrastructure.MySql.Repositories.Base
{
    /// <summary>
    /// Lớp triển khai các hàm CRUD cơ bản bằng Entity Framework Core trên context DUY NHẤT.
    /// </summary>
    /// <typeparam name="TEntity">Thực thể Database (Entity)</typeparam>
    internal abstract class RepositoryBase<TEntity>(ILazyloadProvider lazyloadProvider) : IRepositoryBase<TEntity> where TEntity : class
    {
        internal SoQuyDbContext Context => _lazyloadProvider.LazyGetRequiredService<SoQuyDbContext>();

        protected readonly ILazyloadProvider _lazyloadProvider = lazyloadProvider;

        /// <summary>
        /// Lấy <see cref="DbSet{TEntity}"/> từ context dùng chung.
        /// </summary>
        protected DbSet<TEntity> GetSet() => Context.Set<TEntity>();

        /// <summary>
        /// Lấy toàn bộ danh sách bản ghi và tắt tracking (AsNoTracking) để tối ưu hiệu năng
        /// </summary>
        protected virtual IQueryable<TEntity> GetAll()
        {
            return GetSet().AsNoTracking();
        }

        /// <summary>
        /// Lấy danh sách bản ghi thỏa mãn điều kiện nhất định, tắt tracking
        /// </summary>
        /// <param name="expression">Điều kiện lọc</param>
        protected virtual IQueryable<TEntity> GetByCondition(Expression<Func<TEntity, bool>> expression)
        {
            return GetSet().Where(expression).AsNoTracking();
        }

        public virtual async Task<TEntity?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        {
            return await GetSet().FindAsync([id], cancellationToken);
        }

        public virtual async Task AddAsync(TEntity entity, CancellationToken cancellationToken = default)
        {
            await GetSet().AddAsync(entity, cancellationToken);
        }

        public virtual async Task AddRangeAsync(IEnumerable<TEntity> entities, CancellationToken cancellationToken = default)
        {
            await GetSet().AddRangeAsync(entities, cancellationToken);
        }

        public virtual Task UpdateAsync(TEntity entity, CancellationToken cancellationToken = default)
        {
            GetSet().Update(entity);
            return Task.CompletedTask;
        }

        public virtual Task UpdateRangeAsync(IEnumerable<TEntity> entities, CancellationToken cancellationToken = default)
        {
            GetSet().UpdateRange(entities);
            return Task.CompletedTask;
        }

        public virtual Task DeleteAsync(TEntity entity, CancellationToken cancellationToken = default)
        {
            GetSet().Remove(entity);
            return Task.CompletedTask;
        }

        public virtual Task DeleteRangeAsync(IEnumerable<TEntity> entities, CancellationToken cancellationToken = default)
        {
            GetSet().RemoveRange(entities);
            return Task.CompletedTask;
        }
    }
}
