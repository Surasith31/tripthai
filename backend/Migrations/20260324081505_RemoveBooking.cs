using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class RemoveBooking : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Bookings");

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
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "TourPackages",
                keyColumn: "Id",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "TourPackages",
                keyColumn: "Id",
                keyValue: 2);

            migrationBuilder.DeleteData(
                table: "TourPackages",
                keyColumn: "Id",
                keyValue: 3);

            migrationBuilder.DeleteData(
                table: "TourPackages",
                keyColumn: "Id",
                keyValue: 4);

            migrationBuilder.CreateTable(
                name: "Bookings",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    PackageId = table.Column<int>(type: "integer", nullable: false),
                    UserId = table.Column<int>(type: "integer", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    NumPeople = table.Column<int>(type: "integer", nullable: false),
                    Status = table.Column<string>(type: "text", nullable: false),
                    TotalPrice = table.Column<decimal>(type: "numeric", nullable: false),
                    TravelDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Bookings", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Bookings_TourPackages_PackageId",
                        column: x => x.PackageId,
                        principalTable: "TourPackages",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_Bookings_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_PackageId",
                table: "Bookings",
                column: "PackageId");

            migrationBuilder.CreateIndex(
                name: "IX_Bookings_UserId",
                table: "Bookings",
                column: "UserId");
        }
    }
}
