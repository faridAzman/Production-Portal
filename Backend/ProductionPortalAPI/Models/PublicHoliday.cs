using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProductionPortalAPI.Models
{
    [Table("PublicHoliday", Schema = "dbo")]
    public class PublicHoliday
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [Column(TypeName = "date")]
        public DateTime HolidayDate { get; set; }

        [Required]
        [MaxLength(255)]
        public string HolidayName { get; set; } = string.Empty;

        [Required]
        [MaxLength(100)]
        public string Country { get; set; } = string.Empty;

        [MaxLength(100)]
        public string? State { get; set; }

        [Column(TypeName = "bit")]
        public bool IsRecurring { get; set; } = false;

        [Column(TypeName = "datetime2")]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
