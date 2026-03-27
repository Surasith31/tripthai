using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class RemovePackages : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "PackagePlaces");

            migrationBuilder.DropTable(
                name: "TourPackages");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "TourPackages",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    CoverImage = table.Column<string>(type: "text", nullable: true),
                    Description = table.Column<string>(type: "text", nullable: false),
                    DurationDays = table.Column<int>(type: "integer", nullable: false),
                    IsActive = table.Column<bool>(type: "boolean", nullable: false),
                    MaxPeople = table.Column<int>(type: "integer", nullable: false),
                    Price = table.Column<decimal>(type: "numeric", nullable: false),
                    Title = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TourPackages", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "PackagePlaces",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    PackageId = table.Column<int>(type: "integer", nullable: false),
                    PlaceId = table.Column<int>(type: "integer", nullable: false),
                    DayNumber = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PackagePlaces", x => x.Id);
                    table.ForeignKey(
                        name: "FK_PackagePlaces_Places_PlaceId",
                        column: x => x.PlaceId,
                        principalTable: "Places",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_PackagePlaces_TourPackages_PackageId",
                        column: x => x.PackageId,
                        principalTable: "TourPackages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "TourPackages",
                columns: new[] { "Id", "CoverImage", "Description", "DurationDays", "IsActive", "MaxPeople", "Price", "Title" },
                values: new object[,]
                {
                    { 1, null, "สัมผัสธรรมชาติและวัฒนธรรมภาคเหนือ ดอยอินทนนท์ วัดร่องขุ่น ไนท์บาซาร์", 5, true, 12, 8900m, "เที่ยวเหนือ เชียงใหม่-เชียงราย 5 วัน" },
                    { 2, null, "ผจญภัยใต้ท้องทะเล ดำน้ำ เกาะพีพี หาดป่าตอง พระอาทิตย์ตก", 4, true, 10, 12500m, "ทะเลใต้ ภูเก็ต-กระบี่ 4 วัน" },
                    { 3, null, "ท่องวัดสำคัญ ตลาดน้ำ และน้ำตกสวยงามใกล้กรุงเทพ", 3, true, 15, 5500m, "กรุงเทพ-กาญจนบุรี 3 วัน" },
                    { 4, null, "ปราสาทหินพิมาย อุทยานแห่งชาติเขาใหญ่ วัฒนธรรมอีสาน", 4, true, 12, 7200m, "อีสานมรดกโลก 4 วัน" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_PackagePlaces_PackageId",
                table: "PackagePlaces",
                column: "PackageId");

            migrationBuilder.CreateIndex(
                name: "IX_PackagePlaces_PlaceId",
                table: "PackagePlaces",
                column: "PlaceId");
        }
    }
}
