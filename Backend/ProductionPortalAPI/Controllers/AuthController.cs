using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using ProductionPortalAPI.Data;
using ProductionPortalAPI.Models;
using ProductionPortalAPI.Auth;
using Microsoft.EntityFrameworkCore;

namespace ProductionPortalAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly ISsoTokenValidator _ssoTokenValidator;
        private readonly ILogger<AuthController> _logger;

        public AuthController(
            ApplicationDbContext context,
            IConfiguration configuration,
            ISsoTokenValidator ssoTokenValidator,
            ILogger<AuthController> logger)
        {
            _context = context;
            _configuration = configuration;
            _ssoTokenValidator = ssoTokenValidator;
            _logger = logger;
        }

        public class LoginRequest
        {
            public string UserID { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        public class RegisterRequest
        {
            public string UserID { get; set; } = string.Empty;
            public string Password { get; set; } = string.Empty;
        }

        public class AuthResponse
        {
            public string Token { get; set; } = string.Empty;
            public string UserID { get; set; } = string.Empty;
            public string Role { get; set; } = string.Empty;
            public string Email { get; set; } = string.Empty;
        }

        public class SsoAuthRequest
        {
            public string Token { get; set; } = string.Empty;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            _logger.LogInformation($"{SsoConstants.LOG_PREFIX} Login attempt for user: {request.UserID}");

            var user = await _context.SAUsers
                .FromSqlRaw("SELECT UserID, PasswordHash, 'user' AS Role FROM SysDB.dbo.SAUsers WHERE UserID = {0}", request.UserID)
                .AsNoTracking()
                .FirstOrDefaultAsync();

            if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            {
                _logger.LogWarning($"{SsoConstants.LOG_PREFIX} Login failed for user: {request.UserID} - Invalid credentials");
                return Unauthorized("Invalid user ID or password");
            }

            var token = GenerateJwtToken(new User { UserID = user.UserID, Role = string.IsNullOrWhiteSpace(user.Role) ? "user" : user.Role });
            
            _logger.LogInformation($"{SsoConstants.LOG_PREFIX} Login successful for user: {request.UserID}");
            
            return Ok(new AuthResponse
            {
                Token = token,
                UserID = user.UserID,
                Role = user.Role,
                Email = ConstructEmailFromUserId(user.UserID)
            });
        }

        /// <summary>
        /// SSO authentication endpoint for receiving tokens from WPortal
        /// </summary>
        [HttpPost("sso-authenticate")]
        [Consumes("application/json")]
        public IActionResult SsoAuthenticate([FromBody] SsoAuthRequest request)
        {
            _logger.LogInformation($"{SsoConstants.LOG_PREFIX} SsoAuthenticate endpoint called");

            if (string.IsNullOrWhiteSpace(request.Token))
            {
                _logger.LogWarning($"{SsoConstants.LOG_PREFIX} No token provided in SSO request");
                return BadRequest("SSO token is required");
            }

            // Validate the incoming SSO token from WPortal
            if (!_ssoTokenValidator.TryValidateSsoToken(request.Token, out var principal, out var validationError))
            {
                _logger.LogWarning($"{SsoConstants.LOG_PREFIX} Token validation failed: {validationError}");
                return Unauthorized(validationError);
            }

            // Extract user info from the validated SSO token
            var (userId, role) = _ssoTokenValidator.ExtractUserInfo(principal!);

            if (string.IsNullOrWhiteSpace(userId))
            {
                _logger.LogWarning($"{SsoConstants.LOG_PREFIX} Token missing user ID claim");
                return Unauthorized("SSO token missing user information");
            }

            _logger.LogInformation($"{SsoConstants.LOG_PREFIX} Authentication successful for user: {userId}");
            _ssoTokenValidator.LogAuthenticationAttempt(userId, true);

            // Generate a new JWT token for Production Portal internal use
            var token = GenerateJwtToken(new User { UserID = userId, Role = role ?? "user" });

            return Ok(new AuthResponse
            {
                Token = token,
                UserID = userId,
                Role = role ?? "user",
                Email = ConstructEmailFromUserId(userId)
            });
        }

        [Authorize]
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            // Check if current user is admin
            var currentUserRole = User.FindFirst(ClaimTypes.Role)?.Value;
            if (currentUserRole != "admin")
            {
                return Forbid("Only admins can register new users");
            }

            if (await _context.Users.AnyAsync(u => u.UserID == request.UserID))
            {
                return BadRequest("User ID already exists");
            }

            var user = new User
            {
                UserID = request.UserID,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
                Role = "user" // Default role
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return Ok("User registered successfully");
        }

        [Authorize]
        [HttpPost("logout")]
        public IActionResult Logout()
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? "Unknown";
            _logger.LogInformation($"{SsoConstants.LOG_PREFIX} User logged out: {userId}");
            // In JWT, logout is handled client-side by removing the token
            return Ok("Logged out successfully");
        }

        [Authorize]
        [HttpGet("last-login")]
        public async Task<IActionResult> GetLastLogin()
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrWhiteSpace(userId))
                return Unauthorized("User not found in token");

            try
            {
                // Get the latest audit log entry for this user (or use a dedicated login history table if available)
                // For now, we'll use the timestamp from the JWT token as the current login time
                // In a production system, you'd query a LoginHistory table
                var lastLogin = await _context.AuditLogs
                    .Where(a => a.UserId.ToString() == userId && a.ActionType == "Login")
                    .OrderByDescending(a => a.Timestamp)
                    .FirstOrDefaultAsync();

                if (lastLogin == null)
                {
                    // If no login audit entry, return current time as first login
                    return Ok(new
                    {
                        lastLoginTime = DateTime.Now.ToString("o"),
                        userId = userId,
                        message = "First login or no previous login records"
                    });
                }

                return Ok(new
                {
                    lastLoginTime = lastLogin.Timestamp.ToString("o"),
                    userId = userId
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching last login info");
                return StatusCode(500, new { message = "Error fetching last login info", error = ex.Message });
            }
        }

        private string GenerateJwtToken(User user)
        {
            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.UserID),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                new Claim(ClaimTypes.Name, user.UserID),
                new Claim(ClaimTypes.Role, user.Role)
            };

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"] ?? "DefaultSecretKey123456789"));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                claims: claims,
                expires: DateTime.Now.AddHours(1),
                signingCredentials: creds);

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private string ConstructEmailFromUserId(string userId)
        {
            // Convert UserID (e.g., "farid.abdul") to email format (e.g., "farid.abdul@company.com")
            // If UserID doesn't contain a dot, append @company.com
            if (!userId.Contains("@"))
            {
                return $"{userId}@company.com";
            }
            return userId; // Already in email format
        }
    }
}