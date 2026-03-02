using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProductionPortalAPI.Models
{
    [Table("OP_StockEntryHeader", Schema = "dbo")]
    public class OP_StockEntryHeader
    {
        [Key]
        public int EntryID { get; set; }
        public string? DocNbr { get; set; }
        public DateTime? EntryDate { get; set; }
        public string? UserID { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}