using Microsoft.EntityFrameworkCore;
using ProductionPortalAPI.Models;

namespace ProductionPortalAPI.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

        public DbSet<OP_Product> OP_Products { get; set; }
        public DbSet<OP_StockCategory> OP_StockCategories { get; set; }
        public DbSet<OP_StockEntryHeader> OP_StockEntryHeaders { get; set; }
        public DbSet<OP_StockValue> OP_StockValues { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<SAUser> SAUsers { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Configure relationships if needed
            modelBuilder.Entity<OP_StockValue>()
                .HasOne(v => v.EntryHeader)
                .WithMany()
                .HasForeignKey(v => v.EntryID);

            // Ensure decimal precision/scale are explicit to avoid truncation warnings
            modelBuilder.Entity<OP_StockCategory>()
                .Property(c => c.CrudeFat)
                .HasColumnType("decimal(18,2)");

            modelBuilder.Entity<OP_StockValue>()
                .Property(v => v.Value)
                .HasColumnType("decimal(18,2)");

            // SAUsers is a keyless projection for the existing SysDB.dbo.SAUsers table
            modelBuilder.Entity<SAUser>()
                .HasNoKey()
                .ToTable((string?)null);

            base.OnModelCreating(modelBuilder);
        }
    }
}