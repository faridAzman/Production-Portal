using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using ProductionPortalAPI.Data;
using ProductionPortalAPI.Models;
using System.Security.Claims;

namespace ProductionPortalAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class HolidayController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<HolidayController> _logger;

        public HolidayController(ApplicationDbContext context, ILogger<HolidayController> logger)
        {
            _context = context;
            _logger = logger;
        }

        // GET: api/holiday - List all holidays
        [HttpGet]
        public async Task<ActionResult<List<PublicHoliday>>> GetAllHolidays()
        {
            try
            {
                var holidays = await _context.PublicHolidays
                    .OrderBy(h => h.HolidayDate)
                    .ToListAsync();

                return Ok(holidays);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching holidays");
                return StatusCode(500, new { message = "Error fetching holidays", error = ex.Message });
            }
        }

        // GET: api/holiday/{id} - Get a specific holiday
        [HttpGet("{id}")]
        public async Task<ActionResult<PublicHoliday>> GetHoliday(int id)
        {
            try
            {
                var holiday = await _context.PublicHolidays.FindAsync(id);
                if (holiday == null)
                    return NotFound(new { message = "Holiday not found" });

                return Ok(holiday);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching holiday");
                return StatusCode(500, new { message = "Error fetching holiday", error = ex.Message });
            }
        }

        // POST: api/holiday - Create a new holiday
        [HttpPost]
        [Authorize(Roles = "admin")]
        public async Task<ActionResult<PublicHoliday>> CreateHoliday([FromBody] CreateHolidayRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                    return BadRequest(ModelState);

                var holiday = new PublicHoliday
                {
                    HolidayDate = request.HolidayDate,
                    HolidayName = request.HolidayName,
                    Country = request.Country,
                    State = request.State,
                    IsRecurring = request.IsRecurring
                };

                _context.PublicHolidays.Add(holiday);
                await _context.SaveChangesAsync();

                return CreatedAtAction(nameof(GetHoliday), new { id = holiday.Id }, holiday);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating holiday");
                return StatusCode(500, new { message = "Error creating holiday", error = ex.Message });
            }
        }

        // PUT: api/holiday/{id} - Update a holiday
        [HttpPut("{id}")]
        [Authorize(Roles = "admin")]
        public async Task<IActionResult> UpdateHoliday(int id, [FromBody] UpdateHolidayRequest request)
        {
            try
            {
                if (!ModelState.IsValid)
                    return BadRequest(ModelState);

                var holiday = await _context.PublicHolidays.FindAsync(id);
                if (holiday == null)
                    return NotFound(new { message = "Holiday not found" });

                holiday.HolidayDate = request.HolidayDate;
                holiday.HolidayName = request.HolidayName;
                holiday.Country = request.Country;
                holiday.State = request.State;
                holiday.IsRecurring = request.IsRecurring;

                _context.PublicHolidays.Update(holiday);
                await _context.SaveChangesAsync();

                return Ok(holiday);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating holiday");
                return StatusCode(500, new { message = "Error updating holiday", error = ex.Message });
            }
        }

        // DELETE: api/holiday/{id} - Delete a holiday
        [HttpDelete("{id}")]
        [Authorize(Roles = "admin")]
        public async Task<IActionResult> DeleteHoliday(int id)
        {
            try
            {
                var holiday = await _context.PublicHolidays.FindAsync(id);
                if (holiday == null)
                    return NotFound(new { message = "Holiday not found" });

                _context.PublicHolidays.Remove(holiday);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Holiday deleted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting holiday");
                return StatusCode(500, new { message = "Error deleting holiday", error = ex.Message });
            }
        }
    }

    // Request models
    public class CreateHolidayRequest
    {
        public DateTime HolidayDate { get; set; }
        public string HolidayName { get; set; } = string.Empty;
        public string Country { get; set; } = string.Empty;
        public string? State { get; set; }
        public bool IsRecurring { get; set; }
    }

    public class UpdateHolidayRequest
    {
        public DateTime HolidayDate { get; set; }
        public string HolidayName { get; set; } = string.Empty;
        public string Country { get; set; } = string.Empty;
        public string? State { get; set; }
        public bool IsRecurring { get; set; }
    }
}
