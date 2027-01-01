using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Project.SoQuy.Infrastructure.MySql.Migrations
{
    /// <inheritdoc />
    public partial class AddLoginSessions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Chạy ĐẦU TIÊN và gộp một câu: MySQL không rollback được DDL, mà đây là bước duy nhất có thể hỏng vì dữ liệu
            // (email trùng). Hỏng thì chưa có gì thay đổi, xử lý email trùng xong là chạy lại được.
            migrationBuilder.Sql("ALTER TABLE `AspNetUsers` DROP INDEX `EmailIndex`, ADD UNIQUE INDEX `EmailIndex` (`NormalizedEmail`);");

            migrationBuilder.AddColumn<Guid>(
                name: "ReplacedByTokenId",
                table: "RefreshTokens",
                type: "char(36)",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "SessionId",
                table: "RefreshTokens",
                type: "char(36)",
                nullable: true);

            // Mỗi token đang có thành một phiên riêng → người đang đăng nhập không bị đăng xuất
            migrationBuilder.Sql("UPDATE `RefreshTokens` SET `SessionId` = `Id`;");

            migrationBuilder.AlterColumn<Guid>(
                name: "SessionId",
                table: "RefreshTokens",
                type: "char(36)",
                nullable: false,
                oldClrType: typeof(Guid),
                oldType: "char(36)",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_RefreshTokens_SessionId",
                table: "RefreshTokens",
                column: "SessionId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_RefreshTokens_SessionId",
                table: "RefreshTokens");

            migrationBuilder.DropIndex(
                name: "EmailIndex",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "ReplacedByTokenId",
                table: "RefreshTokens");

            migrationBuilder.DropColumn(
                name: "SessionId",
                table: "RefreshTokens");

            migrationBuilder.CreateIndex(
                name: "EmailIndex",
                table: "AspNetUsers",
                column: "NormalizedEmail");
        }
    }
}
