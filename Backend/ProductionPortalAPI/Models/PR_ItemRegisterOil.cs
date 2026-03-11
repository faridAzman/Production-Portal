using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace ProductionPortalAPI.Models
{
    [Keyless]
    [Table("cv_IV_ItemRegister_OIL", Schema = "dbo")]
    public class PR_ItemRegisterOil
    {
        public string? ShortName { get; set; }

        public string? InvtCode { get; set; }

        public string? InvtDesc { get; set; }
    }
}