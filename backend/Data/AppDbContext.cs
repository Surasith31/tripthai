using Microsoft.EntityFrameworkCore;
using backend.Models;

namespace backend.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Place> Places => Set<Place>();
    public DbSet<Trip> Trips => Set<Trip>();
    public DbSet<TripItem> TripItems => Set<TripItem>();
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<Favorite> Favorites => Set<Favorite>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>()
            .HasIndex(u => u.Email)
            .IsUnique();

        modelBuilder.Entity<Favorite>()
            .HasIndex(f => new { f.UserId, f.PlaceId })
            .IsUnique();

        // Seed Categories
        modelBuilder.Entity<Category>().HasData(
            new Category { Id = 1, Name = "ธรรมชาติ", Icon = "🌿" },
            new Category { Id = 2, Name = "วัด", Icon = "⛩️" },
            new Category { Id = 3, Name = "ชายหาด", Icon = "🏖️" },
            new Category { Id = 4, Name = "ผจญภัย", Icon = "🧗" },
            new Category { Id = 5, Name = "อาหาร", Icon = "🍜" },
            new Category { Id = 6, Name = "วัฒนธรรม", Icon = "🎭" }
        );

        modelBuilder.Entity<Place>().HasData(
            new Place { Id = 1, Name = "วัดพระแก้ว", Description = "วัดที่ศักดิ์สิทธิ์ที่สุดในประเทศไทย ประดิษฐานพระแก้วมรกต", CategoryId = 2, Province = "กรุงเทพฯ", Address = "ถนนหน้าพระลาน แขวงพระบรมมหาราชวัง เขตพระนคร", Lat = 13.7516, Lng = 100.4927, Rating = 4.9, ReviewCount = 1240, OpenTime = "08:30", CloseTime = "15:30", PriceRange = "500 บาท" },
            new Place { Id = 2, Name = "เกาะพีพี", Description = "เกาะสวรรค์น้ำทะเลใส หาดทรายขาว เหมาะสำหรับดำน้ำ", CategoryId = 3, Province = "กระบี่", Address = "อำเภอเมือง จังหวัดกระบี่", Lat = 7.7407, Lng = 98.7784, Rating = 4.8, ReviewCount = 980, PriceRange = "เรือ 600-900 บาท" },
            new Place { Id = 3, Name = "ดอยอินทนนท์", Description = "ยอดดอยสูงที่สุดในประเทศไทย อากาศเย็นสบาย ทะเลหมอก", CategoryId = 1, Province = "เชียงใหม่", Address = "อำเภอจอมทอง จังหวัดเชียงใหม่", Lat = 18.5887, Lng = 98.4868, Rating = 4.7, ReviewCount = 760, PriceRange = "300 บาท" },
            new Place { Id = 4, Name = "หาดป่าตอง", Description = "ชายหาดที่มีชื่อเสียงที่สุดของภูเก็ต คึกคักตลอดวัน", CategoryId = 3, Province = "ภูเก็ต", Address = "ตำบลป่าตอง อำเภอกะทู้ จังหวัดภูเก็ต", Lat = 7.8965, Lng = 98.2972, Rating = 4.5, ReviewCount = 2100, PriceRange = "ฟรี" },
            new Place { Id = 5, Name = "วัดอรุณราชวราราม", Description = "วัดสำคัญริมแม่น้ำเจ้าพระยา หอระฆังสูงเด่นงดงาม", CategoryId = 2, Province = "กรุงเทพฯ", Address = "ถนนอรุณอมรินทร์ แขวงวัดอรุณ เขตบางกอกใหญ่", Lat = 13.7437, Lng = 100.4888, Rating = 4.7, ReviewCount = 890, OpenTime = "08:00", CloseTime = "18:00", PriceRange = "100 บาท" },
            new Place { Id = 6, Name = "อุทยานแห่งชาติเขาใหญ่", Description = "มรดกโลกทางธรรมชาติ มีสัตว์ป่าและน้ำตกสวยงาม", CategoryId = 1, Province = "นครราชสีมา", Address = "อำเภอปากช่อง จังหวัดนครราชสีมา", Lat = 14.4391, Lng = 101.3728, Rating = 4.6, ReviewCount = 1050, OpenTime = "06:00", CloseTime = "18:00", PriceRange = "400 บาท" },
            new Place { Id = 7, Name = "ตลาดน้ำอัมพวา", Description = "ตลาดน้ำยามเย็นที่มีชื่อเสียง อาหารอร่อย บรรยากาศดี", CategoryId = 5, Province = "สมุทรสงคราม", Address = "อำเภออัมพวา จังหวัดสมุทรสงคราม", Lat = 13.4204, Lng = 99.9986, Rating = 4.4, ReviewCount = 670, OpenTime = "12:00", CloseTime = "20:00", PriceRange = "ฟรี" },
            new Place { Id = 8, Name = "เชียงราย ไนท์บาซาร์", Description = "ตลาดกลางคืนสุดคึกคัก สินค้าพื้นเมือง อาหารหลากหลาย", CategoryId = 6, Province = "เชียงราย", Address = "ถนนพหลโยธิน อำเภอเมือง จังหวัดเชียงราย", Lat = 19.9071, Lng = 99.8311, Rating = 4.3, ReviewCount = 430, OpenTime = "18:00", CloseTime = "23:00", PriceRange = "ฟรี" },
            new Place { Id = 9, Name = "น้ำตกเอราวัณ", Description = "น้ำตก 7 ชั้นสวยงาม น้ำใสสีเขียวมรกต มีปลาให้ให้อาหาร", CategoryId = 1, Province = "กาญจนบุรี", Address = "อุทยานแห่งชาติเอราวัณ อำเภอศรีสวัสดิ์ จังหวัดกาญจนบุรี", Lat = 14.3729, Lng = 99.1494, Rating = 4.8, ReviewCount = 1320, OpenTime = "08:00", CloseTime = "16:00", PriceRange = "300 บาท" },
            new Place { Id = 10, Name = "ถนนข้าวสาร", Description = "ย่านท่องเที่ยวชื่อดังระดับโลก บาร์ ร้านอาหาร ที่พัก", CategoryId = 6, Province = "กรุงเทพฯ", Address = "ถนนข้าวสาร แขวงตลาดยอด เขตพระนคร", Lat = 13.7598, Lng = 100.4977, Rating = 4.2, ReviewCount = 3200, PriceRange = "ฟรี" },
            new Place { Id = 11, Name = "ล่องแก่งแม่แตง", Description = "ล่องแก่งสุดตื่นเต้นท่ามกลางธรรมชาติป่าเขา เหมาะสำหรับผู้ที่ชื่นชอบการผจญภัย", CategoryId = 4, Province = "เชียงใหม่", Address = "อำเภอแม่แตง จังหวัดเชียงใหม่", Lat = 19.0814, Lng = 98.7280, Rating = 4.6, ReviewCount = 540, OpenTime = "08:00", CloseTime = "16:00", PriceRange = "850 บาท" },
            new Place { Id = 12, Name = "ปีนผาหินปูนเขาสก", Description = "ปีนผาท่ามกลางป่าฝนเขตร้อน วิวทะเลสาบเชี่ยวหลานสวยงาม", CategoryId = 4, Province = "สุราษฎร์ธานี", Address = "อุทยานแห่งชาติเขาสก อำเภอพนม จังหวัดสุราษฎร์ธานี", Lat = 8.9122, Lng = 98.5267, Rating = 4.5, ReviewCount = 310, OpenTime = "07:00", CloseTime = "17:00", PriceRange = "1200 บาท" }
        );

    }
}
