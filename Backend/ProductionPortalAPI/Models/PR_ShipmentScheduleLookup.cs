using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace ProductionPortalAPI.Models
{
    [Keyless]
    [Table("cv_OM_ShipmentSchedule", Schema = "dbo")]
    public class PR_ShipmentScheduleLookup
    {
        public string? ContractNbr { get; set; }

        public string? ProductAlias { get; set; }

        public decimal? Qty { get; set; }

        public DateTime? ClosingTime { get; set; }
    }
}