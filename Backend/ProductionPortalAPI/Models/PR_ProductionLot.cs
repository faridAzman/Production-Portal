using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProductionPortalAPI.Models
{
    [Table("PR_ProductionLot", Schema = "dbo")]
    public class PR_ProductionLot
    {
        [Key]
        public int ProductionLotID { get; set; }

        [Required]
        [MaxLength(50)]
        public string LotNumber { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string OilCode { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string OilName { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string FgsCode { get; set; } = string.Empty;

        [Required]
        [MaxLength(200)]
        public string FgsName { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string StorageTank { get; set; } = string.Empty;

        public decimal QuantityMt { get; set; }

        public DateTime? SampleSentDate { get; set; }

        public DateTime? EstimatedResultDate { get; set; }

        [Required]
        [MaxLength(20)]
        public string LabType { get; set; } = string.Empty;

        [Required]
        [MaxLength(50)]
        public string TestMethod { get; set; } = "Normal";

        public decimal? DioxinResult { get; set; }

        public decimal? NickelResult { get; set; }

        public DateTime? ProductionStartDate { get; set; }

        public DateTime? ProductionEndDate { get; set; }

        [Required]
        [MaxLength(20)]
        public string Status { get; set; } = "New";

        public bool BypassQaRequest { get; set; }

        [MaxLength(100)]
        public string CreatedBy { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; }

        [MaxLength(100)]
        public string? UpdatedBy { get; set; }

        public DateTime? UpdatedAt { get; set; }

        public List<PR_ProductionLotShipment> Shipments { get; set; } = [];
    }
}