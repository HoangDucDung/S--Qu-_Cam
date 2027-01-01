using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Project.SoQuy.Infrastructure.MySql.Migrations
{
    /// <inheritdoc />
    public partial class AddAccountDeletion : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AccountDeletionRequests",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false),
                    UserId = table.Column<Guid>(type: "char(36)", nullable: true),
                    Status = table.Column<int>(type: "int", nullable: false),
                    Source = table.Column<int>(type: "int", nullable: false),
                    RequestedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    ScheduledDeletionAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    CancelledAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    DataDeletedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    CompletedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    RequestEmailSentAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    CompletionEmailSentAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    CleanupPayload = table.Column<string>(type: "longtext", nullable: true),
                    NextAttemptAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    AttemptCount = table.Column<int>(type: "int", nullable: false),
                    LeaseUntil = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    FailedSteps = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    CreatedBy = table.Column<string>(type: "longtext", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    UpdatedBy = table.Column<string>(type: "longtext", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AccountDeletionRequests", x => x.Id);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            // Viết tay: MySql.EntityFrameworkCore bỏ qua stored: true và sinh ra cột VIRTUAL
            migrationBuilder.Sql(
                "ALTER TABLE `AccountDeletionRequests` ADD COLUMN `PendingUserId` char(36) AS (IF(`Status` = 1, `UserId`, NULL)) STORED NULL AFTER `UserId`;");

            migrationBuilder.CreateTable(
                name: "FundOwnerTransfers",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false),
                    FundId = table.Column<Guid>(type: "char(36)", nullable: false),
                    FromMemberId = table.Column<Guid>(type: "char(36)", nullable: false),
                    ToMemberId = table.Column<Guid>(type: "char(36)", nullable: false),
                    TransferredAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    SeenAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    CreatedBy = table.Column<string>(type: "longtext", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    UpdatedBy = table.Column<string>(type: "longtext", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FundOwnerTransfers", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FundOwnerTransfers_FundMembers_FromMemberId",
                        column: x => x.FromMemberId,
                        principalTable: "FundMembers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FundOwnerTransfers_FundMembers_ToMemberId",
                        column: x => x.ToMemberId,
                        principalTable: "FundMembers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FundOwnerTransfers_Funds_FundId",
                        column: x => x.FundId,
                        principalTable: "Funds",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "AccountDeletionVerifications",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "char(36)", nullable: false),
                    UserId = table.Column<Guid>(type: "char(36)", nullable: false),
                    TokenHash = table.Column<string>(type: "char(64)", fixedLength: true, maxLength: 64, nullable: false),
                    Source = table.Column<int>(type: "int", nullable: false),
                    Provider = table.Column<int>(type: "int", nullable: false),
                    ClientId = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: false),
                    ProviderToken = table.Column<string>(type: "text", nullable: true),
                    ExpiresAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    RequestId = table.Column<Guid>(type: "char(36)", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: false),
                    CreatedBy = table.Column<string>(type: "longtext", nullable: true),
                    UpdatedAt = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    UpdatedBy = table.Column<string>(type: "longtext", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AccountDeletionVerifications", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AccountDeletionVerifications_AccountDeletionRequests_Request~",
                        column: x => x.RequestId,
                        principalTable: "AccountDeletionRequests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_AccountDeletionRequests_PendingUserId",
                table: "AccountDeletionRequests",
                column: "PendingUserId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AccountDeletionRequests_Status_NextAttemptAt",
                table: "AccountDeletionRequests",
                columns: new[] { "Status", "NextAttemptAt" });

            migrationBuilder.CreateIndex(
                name: "IX_AccountDeletionRequests_UserId",
                table: "AccountDeletionRequests",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_AccountDeletionVerifications_ExpiresAt",
                table: "AccountDeletionVerifications",
                column: "ExpiresAt");

            migrationBuilder.CreateIndex(
                name: "IX_AccountDeletionVerifications_RequestId",
                table: "AccountDeletionVerifications",
                column: "RequestId");

            migrationBuilder.CreateIndex(
                name: "IX_AccountDeletionVerifications_TokenHash",
                table: "AccountDeletionVerifications",
                column: "TokenHash",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_AccountDeletionVerifications_UserId",
                table: "AccountDeletionVerifications",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_FundOwnerTransfers_FromMemberId",
                table: "FundOwnerTransfers",
                column: "FromMemberId");

            migrationBuilder.CreateIndex(
                name: "IX_FundOwnerTransfers_FundId",
                table: "FundOwnerTransfers",
                column: "FundId");

            migrationBuilder.CreateIndex(
                name: "IX_FundOwnerTransfers_ToMemberId_SeenAt",
                table: "FundOwnerTransfers",
                columns: new[] { "ToMemberId", "SeenAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AccountDeletionVerifications");

            migrationBuilder.DropTable(
                name: "FundOwnerTransfers");

            migrationBuilder.DropTable(
                name: "AccountDeletionRequests");
        }
    }
}
