using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace FixMyArea.Data.Migrations
{
    /// <inheritdoc />
    public partial class RouteSpecificity : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_RoutingRules_CategoryId_AreaId",
                table: "RoutingRules");

            migrationBuilder.AddColumn<string>(
                name: "Subcategory",
                table: "RoutingRules",
                type: "nvarchar(160)",
                maxLength: 160,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<string>(
                name: "Avatar",
                table: "Profiles",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateIndex(
                name: "IX_RoutingRules_CategoryId_AreaId_Subcategory",
                table: "RoutingRules",
                columns: new[] { "CategoryId", "AreaId", "Subcategory" },
                unique: true,
                filter: "[Active] = 1");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_RoutingRules_CategoryId_AreaId_Subcategory",
                table: "RoutingRules");

            migrationBuilder.DropColumn(
                name: "Subcategory",
                table: "RoutingRules");

            migrationBuilder.DropColumn(
                name: "Avatar",
                table: "Profiles");

            migrationBuilder.CreateIndex(
                name: "IX_RoutingRules_CategoryId_AreaId",
                table: "RoutingRules",
                columns: new[] { "CategoryId", "AreaId" },
                unique: true,
                filter: "[Active] = 1");
        }
    }
}
