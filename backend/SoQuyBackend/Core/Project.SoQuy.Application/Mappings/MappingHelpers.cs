using AutoMapper;
using Project.SoQuy.Domain.Entities.Base;

namespace Project.SoQuy.Application.Mappings
{
    /// <summary>
    /// Hàm dùng chung cho cấu hình AutoMapper (và cho service khi cần cùng quy tắc trước khi map)
    /// </summary>
    internal static class MappingHelpers
    {
        /// <summary>
        /// Bỏ qua các cột kiểm toán của <see cref="BaseEntity"/> khi map VÀO entity — Id / ngày tạo do entity tự sinh,
        /// ngày sửa / cờ xoá do service đặt
        /// </summary>
        public static IMappingExpression<TSource, TDestination> IgnoreBaseEntity<TSource, TDestination>(this IMappingExpression<TSource, TDestination> map)
            where TDestination : BaseEntity
        {
            return map
                .ForMember(d => d.Id, o => o.Ignore())
                .ForMember(d => d.CreatedAt, o => o.Ignore())
                .ForMember(d => d.CreatedBy, o => o.Ignore())
                .ForMember(d => d.UpdatedAt, o => o.Ignore())
                .ForMember(d => d.UpdatedBy, o => o.Ignore())
                .ForMember(d => d.IsDeleted, o => o.Ignore());
        }
    }
}
