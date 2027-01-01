using System.Data;
using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Moq;
using Project.SoQuy.Infrastructure.MySql.Context;
using Project.SoQuy.Libs.DependencyInjection;

namespace Project.SoQuy.Application.Tests.TestSupport
{
    /// <summary>
    /// Ghi lại câu SQL mà EF sắp gửi rồi CHẶN, không mở kết nối nào. Dùng để kiểm câu SQL của repository (khóa dòng, query filter) khi
    /// không có MySQL; kết quả trả về là giả nên không thay được việc chạy trên MySQL thật.
    /// </summary>
    internal sealed class SqlRecorder : DbCommandInterceptor, IDbConnectionInterceptor
    {
        private readonly Queue<DataTable> _results = new();

        /// <summary>Các câu đã chạy, theo thứ tự</summary>
        public List<string> Commands { get; } = [];

        /// <summary>Giá trị tham số của từng câu trong <see cref="Commands"/></summary>
        public List<List<object?>> Parameters { get; } = [];

        /// <summary>DbContext thật (đúng provider MySQL) với chuỗi kết nối giả</summary>
        public SoQuyDbContext CreateContext() =>
            new(new DbContextOptionsBuilder<SoQuyDbContext>()
                .UseMySQL(MySqlConnectionStrings.WithUtf8mb4("Server=invalid.localhost;Port=1;Database=x;User=x;"))
                .AddInterceptors(this)
                .Options);

        /// <summary>Provider trả về context của <see cref="CreateContext"/>, đủ để dựng repository</summary>
        public ILazyloadProvider CreateProvider()
        {
            var context = CreateContext();
            var provider = new Mock<ILazyloadProvider>();
            provider.Setup(x => x.LazyGetRequiredService<SoQuyDbContext>()).Returns(context);
            return provider.Object;
        }

        /// <summary>Câu đọc kế tiếp trả về một dòng, một cột. Không gọi → câu đọc trả về rỗng</summary>
        public void EnqueueScalar<T>(T value)
        {
            var table = new DataTable();
            table.Columns.Add("v", typeof(T));
            table.Rows.Add(value);
            _results.Enqueue(table);
        }

        /// <summary>Câu đọc kế tiếp trả về 0 dòng nhưng đủ cột của entity — <c>FromSql</c> đòi có đủ cột</summary>
        public void EnqueueEmpty<TEntity>()
        {
            var table = new DataTable();
            foreach (var property in typeof(TEntity).GetProperties()) table.Columns.Add(property.Name);
            _results.Enqueue(table);
        }

        public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(DbCommand command, CommandEventData eventData,
            InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
        {
            Record(command);
            var table = _results.Count > 0 ? _results.Dequeue() : new DataTable();
            return new(InterceptionResult<DbDataReader>.SuppressWithResult(table.CreateDataReader()));
        }

        public override ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(DbCommand command, CommandEventData eventData,
            InterceptionResult<int> result, CancellationToken cancellationToken = default)
        {
            Record(command);
            return new(InterceptionResult<int>.SuppressWithResult(1));
        }

        public ValueTask<InterceptionResult> ConnectionOpeningAsync(DbConnection connection, ConnectionEventData eventData,
            InterceptionResult result, CancellationToken cancellationToken = default) => new(InterceptionResult.Suppress());

        public InterceptionResult ConnectionOpening(DbConnection connection, ConnectionEventData eventData, InterceptionResult result) =>
            InterceptionResult.Suppress();

        private void Record(DbCommand command)
        {
            Commands.Add(command.CommandText.ReplaceLineEndings(" ").Trim());
            Parameters.Add(command.Parameters.Cast<DbParameter>().Select(p => p.Value).ToList());
        }
    }
}
