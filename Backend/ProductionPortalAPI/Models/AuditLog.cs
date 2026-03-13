using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProductionPortalAPI.Models
{
    [Table("AuditLog", Schema = "dbo")]
    public class AuditLog
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        [MaxLength(100)]
        public string ActionType { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? ResourceType { get; set; }

        public int? ResourceId { get; set; }

        [Required]
        [Column(TypeName = "datetime2")]
        public DateTime Timestamp { get; set; } = DateTime.UtcNow;

        [MaxLength(50)]
        public string Status { get; set; } = "Success"; // Success or Failed

        [Column(TypeName = "nvarchar(max)")]
        public string? Details { get; set; }
    }
}
