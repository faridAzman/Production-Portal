using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProductionPortalAPI.Models
{
    [Table("PR_ProductionLotLine", Schema = "dbo")]
    public class PR_ProductionLotLine
    {
        [Key]
        public int ProductionLotLineID { get; set; }

        public int ProductionLotID { get; set; }

        [Required]
        [MaxLength(100)]
        public string ShipmentNo { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string Location { get; set; } = string.Empty;

        [MaxLength(100)]
        public string CreatedBy { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; }

        [MaxLength(100)]
        public string? UpdatedBy { get; set; }

        public DateTime? UpdatedAt { get; set; }

        [ForeignKey(nameof(ProductionLotID))]
        public PR_ProductionLot? ProductionLot { get; set; }
    }
}