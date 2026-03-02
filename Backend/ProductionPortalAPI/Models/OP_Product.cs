using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProductionPortalAPI.Models
{
    [Table("OP_Products", Schema = "dbo")]
    
    public class OP_Product
    {
        [Key]
        public int ProductID { get; set; }
        public string? ProductCode { get; set; }
        public string? GroupName { get; set; }
        public bool? IsTrial { get; set; }
        // Audit fields persisted in DB
        public string? CreatedBy { get; set; }

        public DateTime? CreatedAt { get; set; }

        public string? UpdatedBy { get; set; }

        public DateTime? UpdatedAt { get; set; }
    }
}