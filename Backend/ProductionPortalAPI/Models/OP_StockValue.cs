using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProductionPortalAPI.Models
{
    [Table("OP_StockValues", Schema = "dbo")]
    public class OP_StockValue
    {
        [Key]
        public int ValueID { get; set; }
        public int? CategoryID { get; set; }
        public int? ProductID { get; set; }
        [Column(TypeName = "decimal(18,2)")]
        public decimal? Value { get; set; }
        public string UserID { get; set; } = string.Empty;
        public int? EntryID { get; set; }

        [ForeignKey("EntryID")]
        public OP_StockEntryHeader? EntryHeader { get; set; }
    }
}