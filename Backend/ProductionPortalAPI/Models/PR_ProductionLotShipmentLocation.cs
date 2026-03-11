using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProductionPortalAPI.Models
{
    [Table("PR_ProductionLotShipmentLocation", Schema = "dbo")]
    public class PR_ProductionLotShipmentLocation
    {
        [Key]
        public int ProductionLotShipmentLocationID { get; set; }

        public int ProductionLotShipmentID { get; set; }

        [Required]
        [MaxLength(50)]
        public string Location { get; set; } = string.Empty;

        [MaxLength(100)]
        public string CreatedBy { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; }

        [MaxLength(100)]
        public string? UpdatedBy { get; set; }

        public DateTime? UpdatedAt { get; set; }

        [ForeignKey(nameof(ProductionLotShipmentID))]
        public PR_ProductionLotShipment? ProductionLotShipment { get; set; }
    }
}