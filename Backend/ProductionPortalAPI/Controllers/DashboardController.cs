using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using ProductionPortalAPI.Data;
using System.Security.Claims;

namespace ProductionPortalAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class DashboardController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<DashboardController> _logger;

        public DashboardController(ApplicationDbContext context, ILogger<DashboardController> logger)
        {
            _context = context;
            _logger = logger;
        }

        public class KPIMetrics
        {
            public int TotalPositions { get; set; }
            public decimal TotalStockValue { get; set; }
            public int RecentEntries { get; set; }
            public int ActiveUsers { get; set; }
        }

        public class ChartDataPoint
        {
            public string Name { get; set; } = string.Empty;
            public int Value { get; set; }
            public decimal? Percentage { get; set; }
        }

        public class ChartData
        {
            public List<ChartDataPoint> DistributionByCategory { get; set; } = new();
            public List<ChartDataPoint> StockByCategory { get; set; } = new();
        }

        public class ActivityLogEntry
        {
            public string Id { get; set; } = string.Empty;
            public string Timestamp { get; set; } = string.Empty;
            public string UserName { get; set; } = string.Empty;
            public string Action { get; set; } = string.Empty;
            public string RecordType { get; set; } = string.Empty;
            public string RecordId { get; set; } = string.Empty;
            public string? Details { get; set; }
        }

        public class ActivityLogResponse
        {
            public List<ActivityLogEntry> Items { get; set; } = new();
            public int TotalCount { get; set; }
            public int Page { get; set; }
            public int PageSize { get; set; }
            public int TotalPages { get; set; }
        }

        // GET: api/dashboard/metrics
        [HttpGet("metrics")]
        public async Task<ActionResult<KPIMetrics>> GetMetrics()
        {
            try
            {
                // Total Positions - count of all oil position entries
                int totalPositions = await _context.OP_StockEntryHeaders
                    .CountAsync();

                // Total Stock Value - sum of all stock values
                decimal totalStockValue = await _context.OP_StockValues
                    .SumAsync(v => (decimal?)v.Value) ?? 0;

                // Recent Entries - entries from last 30 days
                var thirtyDaysAgo = DateTime.Now.AddDays(-30);
                int recentEntries = await _context.OP_StockEntryHeaders
                    .Where(h => h.EntryDate >= thirtyDaysAgo)
                    .CountAsync();

                // Active Users - distinct users with entries in last 30 days
                int activeUsers = await _context.OP_StockEntryHeaders
                    .Where(h => h.EntryDate >= thirtyDaysAgo)
                    .Select(h => h.UserID)
                    .Distinct()
                    .CountAsync();

                var metrics = new KPIMetrics
                {
                    TotalPositions = totalPositions,
                    TotalStockValue = totalStockValue,
                    RecentEntries = recentEntries,
                    ActiveUsers = activeUsers
                };

                return Ok(metrics);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching KPI metrics");
                return StatusCode(500, new { message = "Error fetching metrics", error = ex.Message });
            }
        }

        // GET: api/dashboard/chart-data
        [HttpGet("chart-data")]
        public async Task<ActionResult<ChartData>> GetChartData()
        {
            try
            {
                // Distribution by Category - count of entries per category
                var distributionByCategory = await _context.OP_StockValues
                    .GroupBy(v => v.CategoryID)
                    .Select(g => new ChartDataPoint
                    {
                        Name = g.Key.ToString() ?? "Unknown",
                        Value = g.Count()
                    })
                    .OrderByDescending(x => x.Value)
                    .ToListAsync();

                // Stock by Category - total value per category
                var stockByCategory = await _context.OP_StockValues
                    .GroupBy(v => v.CategoryID)
                    .Select(g => new
                    {
                        CategoryId = g.Key,
                        TotalValue = g.Sum(v => (decimal?)v.Value) ?? 0,
                        Count = g.Count()
                    })
                    .ToListAsync();

                // Calculate total for percentage
                var totalValue = stockByCategory.Sum(x => x.TotalValue);

                var stockByCategoryWithPercentage = stockByCategory
                    .Select(x => new ChartDataPoint
                    {
                        Name = x.CategoryId.ToString() ?? "Unknown",
                        Value = (int)x.TotalValue,
                        Percentage = totalValue > 0 ? Math.Round((x.TotalValue / totalValue) * 100, 2) : 0
                    })
                    .OrderByDescending(x => x.Value)
                    .ToList();

                if (!distributionByCategory.Any())
                {
                    // Provide default data if no records exist
                    distributionByCategory = new List<ChartDataPoint>
                    {
                        new() { Name = "No Data", Value = 0 }
                    };
                }

                if (!stockByCategoryWithPercentage.Any())
                {
                    stockByCategoryWithPercentage = new List<ChartDataPoint>
                    {
                        new() { Name = "No Data", Value = 0, Percentage = 0 }
                    };
                }

                var chartData = new ChartData
                {
                    DistributionByCategory = distributionByCategory,
                    StockByCategory = stockByCategoryWithPercentage
                };

                return Ok(chartData);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching chart data");
                return StatusCode(500, new { message = "Error fetching chart data", error = ex.Message });
            }
        }

        // GET: api/dashboard/activity-log?page=1&pageSize=20
        [HttpGet("activity-log")]
        public async Task<ActionResult<ActivityLogResponse>> GetActivityLog([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            try
            {
                // Validate pagination parameters
                if (page < 1) page = 1;
                if (pageSize < 1 || pageSize > 100) pageSize = 20;

                // Get total count
                int totalCount = await _context.OP_StockEntryHeaders.CountAsync();

                // Get paginated entries
                var entries = await _context.OP_StockEntryHeaders
                    .OrderByDescending(h => h.EntryDate)
                    .Skip((page - 1) * pageSize)
                    .Take(pageSize)
                    .Select(h => new ActivityLogEntry
                    {
                        Id = h.EntryID.ToString(),
                        Timestamp = (h.EntryDate ?? DateTime.Now).ToString("o"), // Handle nullable DateTime
                        UserName = h.UserID ?? "Unknown", // Handle nullable string
                        Action = "Created", // Default action - could be enhanced with audit logs
                        RecordType = "Oil Position",
                        RecordId = h.EntryID.ToString(),
                        Details = string.IsNullOrEmpty(h.DocNbr) ? "No document" : $"Document: {h.DocNbr}"
                    })
                    .ToListAsync();

                int totalPages = (totalCount + pageSize - 1) / pageSize;

                var response = new ActivityLogResponse
                {
                    Items = entries,
                    TotalCount = totalCount,
                    Page = page,
                    PageSize = pageSize,
                    TotalPages = totalPages
                };

                return Ok(response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching activity log");
                return StatusCode(500, new { message = "Error fetching activity log", error = ex.Message });
            }
        }

        // GET: api/dashboard/active-users
        [HttpGet("active-users")]
        public async Task<ActionResult<int>> GetActiveUsers([FromQuery] int minutesWindow = 30)
        {
            try
            {
                // Count distinct users with activity in the last N minutes
                var cutoffTime = DateTime.Now.AddMinutes(-minutesWindow);
                var activeUsersCount = await _context.OP_StockEntryHeaders
                    .Where(h => h.EntryDate >= cutoffTime)
                    .Select(h => h.UserID)
                    .Distinct()
                    .CountAsync();

                return Ok(activeUsersCount);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching active users count");
                return StatusCode(500, new { message = "Error fetching active users", error = ex.Message });
            }
        }

        // GET: api/dashboard/public-holidays?year=2026&country=Malaysia&state=
        [HttpGet("public-holidays")]
        public async Task<ActionResult<List<object>>> GetPublicHolidays([FromQuery] int year = 0, [FromQuery] string country = "Malaysia", [FromQuery] string? state = null)
        {
            try
            {
                if (year == 0)
                    year = DateTime.Now.Year;

                var query = _context.PublicHolidays.AsQueryable();

                // Filter by country first
                if (!string.IsNullOrWhiteSpace(country))
                    query = query.Where(h => h.Country == country);

                // Filter by state if provided
                if (!string.IsNullOrWhiteSpace(state))
                    query = query.Where(h => string.IsNullOrWhiteSpace(h.State) || h.State == state);

                var holidays = await query.ToListAsync();

                // Process holidays in memory to handle recurring holidays with adjusted dates
                var processedHolidays = new List<dynamic>();
                foreach (var h in holidays)
                {
                    if (h.IsRecurring)
                    {
                        // For recurring holidays, adjust the date to the requested year
                        var adjustedDate = new DateTime(year, h.HolidayDate.Month, h.HolidayDate.Day);
                        processedHolidays.Add(new
                        {
                            h.Id,
                            HolidayDate = adjustedDate,
                            h.HolidayName,
                            h.Country,
                            h.State,
                            h.IsRecurring
                        });
                    }
                    else if (h.HolidayDate.Year == year)
                    {
                        // Only include non-recurring holidays from the requested year
                        processedHolidays.Add(new
                        {
                            h.Id,
                            h.HolidayDate,
                            h.HolidayName,
                            h.Country,
                            h.State,
                            h.IsRecurring
                        });
                    }
                }

                var result = processedHolidays
                    .OrderBy(h => h.HolidayDate)
                    .ToList();

                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching public holidays");
                return StatusCode(500, new { message = "Error fetching public holidays", error = ex.Message });
            }
        }
    }
}
