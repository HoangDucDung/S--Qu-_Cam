namespace Project.SoQuy.Libs.DependencyInjection
{
    /// <summary>
    /// Bộ lấy service có cache theo phạm vi (scope): mỗi kiểu chỉ resolve MỘT lần rồi dùng lại —
    /// nền của <see cref="ILazyloadProvider"/> (service lấy phụ thuộc qua computed property mà không tạo lại)
    /// </summary>
    public interface ICachedServiceProviderBase
    {
        /// <summary>
        /// Lấy service kiểu <typeparamref name="T"/> (cache lần đầu); chưa đăng ký → trả <paramref name="defaultValue"/>
        /// </summary>
        T GetService<T>(T defaultValue);

        /// <summary>
        /// Lấy service theo kiểu (cache lần đầu); chưa đăng ký → trả <paramref name="defaultValue"/>
        /// </summary>
        object GetService(Type serviceType, object defaultValue);

        /// <summary>
        /// Lấy service bắt buộc kiểu <typeparamref name="T"/> (cache lần đầu); chưa đăng ký → ném InvalidOperationException
        /// </summary>
        T GetRequiredService<T>();

        /// <summary>
        /// Lấy service bắt buộc theo kiểu (cache lần đầu); chưa đăng ký → ném InvalidOperationException
        /// (<paramref name="defaultValue"/> chỉ dùng khi service resolve ra null)
        /// </summary>
        object GetRequiredService(Type serviceType, object defaultValue);

        /// <summary>
        /// Lấy service kiểu <typeparamref name="T"/>; lần đầu tạo bằng <paramref name="factory"/> rồi cache cho cả scope
        /// </summary>
        T GetService<T>(Func<IServiceProvider, object> factory);

        /// <summary>
        /// Lấy service theo kiểu; lần đầu tạo bằng <paramref name="factory"/> rồi cache cho cả scope
        /// </summary>
        object GetService(Type serviceType, Func<IServiceProvider, object> factory);
    }
}
