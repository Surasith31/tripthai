using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class AddAdventureSeeds : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "Places",
                columns: new[] { "Id", "Address", "CategoryId", "CloseTime", "CoverImage", "Description", "Lat", "Lng", "Name", "OpenTime", "PriceRange", "Province", "Rating", "ReviewCount" },
                values: new object[,]
                {
                    { 11, "อำเภอแม่แตง จังหวัดเชียงใหม่", 4, "16:00", null, "ล่องแก่งสุดตื่นเต้นท่ามกลางธรรมชาติป่าเขา เหมาะสำหรับผู้ที่ชื่นชอบการผจญภัย", 19.081399999999999, 98.727999999999994, "ล่องแก่งแม่แตง", "08:00", "850 บาท", "เชียงใหม่", 4.5999999999999996, 540 },
                    { 12, "อุทยานแห่งชาติเขาสก อำเภอพนม จังหวัดสุราษฎร์ธานี", 4, "17:00", null, "ปีนผาท่ามกลางป่าฝนเขตร้อน วิวทะเลสาบเชี่ยวหลานสวยงาม", 8.9122000000000003, 98.526700000000005, "ปีนผาหินปูนเขาสก", "07:00", "1200 บาท", "สุราษฎร์ธานี", 4.5, 310 }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 11);

            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 12);
        }
    }
}
