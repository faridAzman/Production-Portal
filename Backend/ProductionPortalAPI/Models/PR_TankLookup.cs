using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace ProductionPortalAPI.Models
{
    [Keyless]
    [Table("Stk_TankMaster", Schema = "dbo")]
    public class PR_TankLookup
    {
        public string? TankID { get; set; }

        public string? Description { get; set; }

        public bool Active { get; set; }
    }
}