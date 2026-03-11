namespace ProductionPortalAPI.Models
{
    public class ProductionLotRackLocationOptions
    {
        public const string SectionName = "ProductionLotRackLocations";

        public List<RackSystemOptions> Systems { get; set; } = [];
    }

    public class RackSystemOptions
    {
        public string Code { get; set; } = string.Empty;
        public int Rows { get; set; }
        public List<string> Columns { get; set; } = [];
    }
}