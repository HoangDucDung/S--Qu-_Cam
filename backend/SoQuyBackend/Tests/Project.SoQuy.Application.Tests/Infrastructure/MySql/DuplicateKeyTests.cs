using System.Reflection;
using Microsoft.EntityFrameworkCore;
using MySql.Data.MySqlClient;
using Project.SoQuy.Infrastructure.MySql.Context;

namespace Project.SoQuy.Application.Tests.Infrastructure.MySql
{
    /// <summary>
    /// Nhận ra lỗi trùng khoá của MySQL (1062), không nhầm với lỗi khác
    /// </summary>
    public class DuplicateKeyTests
    {
        private static MySqlException Error(int number) =>
            (MySqlException)typeof(MySqlException)
                .GetConstructor(BindingFlags.Instance | BindingFlags.NonPublic, [typeof(string), typeof(int)])!
                .Invoke(["lỗi", number]);

        [Theory]
        [InlineData(1062, true)]
        [InlineData(1452, false)] // sai khoá ngoại
        public void ChiMa1062(int number, bool expected)
        {
            Assert.Equal(expected, SoQuyDbContext.IsDuplicateKey(new DbUpdateException("x", Error(number))));
        }

        [Fact]
        public void KhongPhaiLoiMySql_KhongNhan()
        {
            Assert.False(SoQuyDbContext.IsDuplicateKey(new DbUpdateException("x", new InvalidOperationException())));
        }
    }
}
