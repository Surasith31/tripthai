using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace backend.Migrations
{
    /// <inheritdoc />
    public partial class SeedPlaces : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "Places",
                columns: new[] { "Id", "Address", "CategoryId", "CloseTime", "CoverImage", "Description", "Lat", "Lng", "Name", "OpenTime", "PriceRange", "Province", "Rating", "ReviewCount" },
                values: new object[,]
                {
                    { 1, "ถนนหน้าพระลาน แขวงพระบรมมหาราชวัง เขตพระนคร", 2, "15:30", null, "วัดที่ศักดิ์สิทธิ์ที่สุดในประเทศไทย ประดิษฐานพระแก้วมรกต", 13.7516, 100.4927, "วัดพระแก้ว", "08:30", "500 บาท", "กรุงเทพฯ", 4.9000000000000004, 1240 },
                    { 2, "อำเภอเมือง จังหวัดกระบี่", 3, null, null, "เกาะสวรรค์น้ำทะเลใส หาดทรายขาว เหมาะสำหรับดำน้ำ", 7.7407000000000004, 98.778400000000005, "เกาะพีพี", null, "เรือ 600-900 บาท", "กระบี่", 4.7999999999999998, 980 },
                    { 3, "อำเภอจอมทอง จังหวัดเชียงใหม่", 1, null, null, "ยอดดอยสูงที่สุดในประเทศไทย อากาศเย็นสบาย ทะเลหมอก", 18.588699999999999, 98.486800000000002, "ดอยอินทนนท์", null, "300 บาท", "เชียงใหม่", 4.7000000000000002, 760 },
                    { 4, "ตำบลป่าตอง อำเภอกะทู้ จังหวัดภูเก็ต", 3, null, null, "ชายหาดที่มีชื่อเสียงที่สุดของภูเก็ต คึกคักตลอดวัน", 7.8964999999999996, 98.297200000000004, "หาดป่าตอง", null, "ฟรี", "ภูเก็ต", 4.5, 2100 },
                    { 5, "ถนนอรุณอมรินทร์ แขวงวัดอรุณ เขตบางกอกใหญ่", 2, "18:00", null, "วัดสำคัญริมแม่น้ำเจ้าพระยา หอระฆังสูงเด่นงดงาม", 13.7437, 100.4888, "วัดอรุณราชวราราม", "08:00", "100 บาท", "กรุงเทพฯ", 4.7000000000000002, 890 },
                    { 6, "อำเภอปากช่อง จังหวัดนครราชสีมา", 1, "18:00", null, "มรดกโลกทางธรรมชาติ มีสัตว์ป่าและน้ำตกสวยงาม", 14.4391, 101.3728, "อุทยานแห่งชาติเขาใหญ่", "06:00", "400 บาท", "นครราชสีมา", 4.5999999999999996, 1050 },
                    { 7, "อำเภออัมพวา จังหวัดสมุทรสงคราม", 5, "20:00", null, "ตลาดน้ำยามเย็นที่มีชื่อเสียง อาหารอร่อย บรรยากาศดี", 13.420400000000001, 99.998599999999996, "ตลาดน้ำอัมพวา", "12:00", "ฟรี", "สมุทรสงคราม", 4.4000000000000004, 670 },
                    { 8, "ถนนพหลโยธิน อำเภอเมือง จังหวัดเชียงราย", 6, "23:00", null, "ตลาดกลางคืนสุดคึกคัก สินค้าพื้นเมือง อาหารหลากหลาย", 19.9071, 99.831100000000006, "เชียงราย ไนท์บาซาร์", "18:00", "ฟรี", "เชียงราย", 4.2999999999999998, 430 },
                    { 9, "อุทยานแห่งชาติเอราวัณ อำเภอศรีสวัสดิ์ จังหวัดกาญจนบุรี", 1, "16:00", null, "น้ำตก 7 ชั้นสวยงาม น้ำใสสีเขียวมรกต มีปลาให้ให้อาหาร", 14.3729, 99.1494, "น้ำตกเอราวัณ", "08:00", "300 บาท", "กาญจนบุรี", 4.7999999999999998, 1320 },
                    { 10, "ถนนข้าวสาร แขวงตลาดยอด เขตพระนคร", 6, null, null, "ย่านท่องเที่ยวชื่อดังระดับโลก บาร์ ร้านอาหาร ที่พัก", 13.7598, 100.49769999999999, "ถนนข้าวสาร", null, "ฟรี", "กรุงเทพฯ", 4.2000000000000002, 3200 }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 2);

            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 3);

            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 4);

            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 5);

            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 6);

            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 7);

            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 8);

            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 9);

            migrationBuilder.DeleteData(
                table: "Places",
                keyColumn: "Id",
                keyValue: 10);
        }
    }
}
