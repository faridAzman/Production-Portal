using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProductionPortalAPI.Models
{
    [Table("OP_StockCategories", Schema = "dbo")]
    
    public class OP_StockCategory
    {
        [Key]
        public int CategoryID { get; set; }
        public string? No { get; set; }
        public string? Description { get; set; }
        public string? ProductRow { get; set; }
        [Column(TypeName = "decimal(18,2)")]
        public decimal? CrudeFat { get; set; }
        public string? UOM { get; set; }
        // Audit fields persisted in DB
        public string? CreatedBy { get; set; }

        public DateTime? CreatedAt { get; set; }

        public string? UpdatedBy { get; set; }

        public DateTime? UpdatedAt { get; set; }
    }
}