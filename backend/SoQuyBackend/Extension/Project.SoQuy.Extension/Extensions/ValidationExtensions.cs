using System.Diagnostics.CodeAnalysis;

namespace Project.SoQuy.Extension
{
    public static class ValidationExtensions
    {
        public static bool IsNullOrEmpty([NotNullWhen(false)] this string? value) => string.IsNullOrEmpty(value);
        public static bool IsNullOrWhiteSpace([NotNullWhen(false)] this string? value) => string.IsNullOrWhiteSpace(value);
        public static bool HasValue([NotNullWhen(true)] this string? value) => !string.IsNullOrEmpty(value);
        public static bool IsNullOrEmpty<T>([NotNullWhen(false)] this IEnumerable<T>? enumerable) => enumerable == null || !enumerable.Any();
        public static bool HasValue<T>([NotNullWhen(true)] this IEnumerable<T>? enumerable) => enumerable != null && enumerable.Any();
    }
}

