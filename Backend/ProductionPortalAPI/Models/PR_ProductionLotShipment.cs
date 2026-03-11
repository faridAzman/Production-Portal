using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProductionPortalAPI.Models
{
    [Table("PR_ProductionLotShipment", Schema = "dbo")]
    public class PR_ProductionLotShipment
    {
        [Key]
        public int ProductionLotShipmentID { get; set; }

        public int ProductionLotID { get; set; }

        [Required]
        [MaxLength(100)]
        public string ShipmentNo { get; set; } = string.Empty;

        public decimal? QtyShip { get; set; }

        public decimal? AllocatedQtyMt { get; set; }

        [MaxLength(100)]
        public string CreatedBy { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; }

        [MaxLength(100)]
        public string? UpdatedBy { get; set; }

        public DateTime? UpdatedAt { get; set; }

        [ForeignKey(nameof(ProductionLotID))]
        public PR_ProductionLot? ProductionLot { get; set; }

        public List<PR_ProductionLotShipmentLocation> Locations { get; set; } = [];
    }
}