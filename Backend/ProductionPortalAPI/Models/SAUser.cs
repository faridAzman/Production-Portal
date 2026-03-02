using System.ComponentModel.DataAnnotations.Schema;

namespace ProductionPortalAPI.Models
{
    [Table("SAUsers", Schema = "dbo")]
    public class SAUser
    {
        [Column("UserID")]
        public string UserID { get; set; } = string.Empty;
        
        public string PasswordHash { get; set; } = string.Empty;
        
        public string Role { get; set; } = "user";
    }
}
