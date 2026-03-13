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
        public DbSet<PR_ItemRegisterFgs> PR_ItemRegisterFgs { get; set; }
        public DbSet<PR_ItemRegisterOil> PR_ItemRegisterOils { get; set; }
        public DbSet<PR_ProductionLot> PR_ProductionLots { get; set; }
        public DbSet<PR_ProductionLotLine> PR_ProductionLotLines { get; set; }
        public DbSet<PR_ProductionLotShipment> PR_ProductionLotShipments { get; set; }
        public DbSet<PR_ProductionLotShipmentLocation> PR_ProductionLotShipmentLocations { get; set; }
        public DbSet<PR_ShipmentScheduleLookup> PR_ShipmentScheduleLookups { get; set; }
        public DbSet<PR_TankLookup> PR_TankLookups { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<SAUser> SAUsers { get; set; }
        public DbSet<PublicHoliday> PublicHolidays { get; set; }
        public DbSet<AuditLog> AuditLogs { get; set; }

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

            modelBuilder.Entity<PR_ProductionLot>()
                .Property(item => item.QuantityMt)
                .HasColumnType("decimal(18,3)");

            modelBuilder.Entity<PR_ProductionLot>()
                .Property(item => item.DioxinResult)
                .HasColumnType("decimal(18,4)");

            modelBuilder.Entity<PR_ProductionLot>()
                .Property(item => item.NickelResult)
                .HasColumnType("decimal(18,4)");

            modelBuilder.Entity<PR_ProductionLot>()
                .HasMany(item => item.Shipments)
                .WithOne(shipment => shipment.ProductionLot)
                .HasForeignKey(shipment => shipment.ProductionLotID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<PR_ProductionLotShipment>()
                .Property(item => item.QtyShip)
                .HasColumnType("decimal(18,3)");

            modelBuilder.Entity<PR_ProductionLotShipment>()
                .Property(item => item.AllocatedQtyMt)
                .HasColumnType("decimal(18,3)");

            modelBuilder.Entity<PR_ProductionLotShipment>()
                .HasMany(item => item.Locations)
                .WithOne(location => location.ProductionLotShipment)
                .HasForeignKey(location => location.ProductionLotShipmentID)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<PR_ProductionLotShipment>()
                .HasIndex(item => new { item.ProductionLotID, item.ShipmentNo })
                .IsUnique();

            modelBuilder.Entity<PR_ProductionLotShipmentLocation>()
                .HasIndex(item => new { item.ProductionLotShipmentID, item.Location })
                .IsUnique();

            modelBuilder.Entity<PR_ProductionLotLine>()
                .HasIndex(line => new { line.ProductionLotID, line.ShipmentNo, line.Location })
                .IsUnique();

            modelBuilder.Entity<PR_ItemRegisterOil>()
                .HasNoKey()
                .ToView("cv_IV_ItemRegister_OIL");

            modelBuilder.Entity<PR_ItemRegisterFgs>()
                .HasNoKey()
                .ToView("cv_IV_ItemRegister_FGS");

            modelBuilder.Entity<PR_ShipmentScheduleLookup>()
                .HasNoKey()
                .ToView("cv_OM_ShipmentSchedule");

            modelBuilder.Entity<PR_TankLookup>()
                .HasNoKey()
                .ToTable("Stk_TankMaster");

            // SAUsers is a keyless projection for the existing SysDB.dbo.SAUsers table
            modelBuilder.Entity<SAUser>()
                .HasNoKey()
                .ToTable((string?)null);

            base.OnModelCreating(modelBuilder);
        }
    }
}