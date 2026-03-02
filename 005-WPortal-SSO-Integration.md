# WPortal SSO Integration Guide
## Generating and Sending SSO Tokens to Production Portal

This guide is for the WPortal team to implement the SSO token generation and redirect mechanism.

---

## Overview

When a user clicks "Production Module" in WPortal:
1. WPortal generates a signed JWT token containing user's identity
2. WPortal redirects browser to Production Portal `/sso-login` endpoint with the token
3. Production Portal validates the token signature
4. If valid, Production Portal logs the user in automatically
5. User sees the dashboard without logging in again

---

## Implementation in WPortal

### Step 1: Create SSO Token Generator Class

Create a new file in your WPortal project: `Services/SsoTokenGenerator.cs`

```csharp
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace WPortal.Services
{
    /// <summary>
    /// Generates SSO tokens for Production Portal
    /// </summary>
    public class SsoTokenGenerator
    {
        // ========== CRITICAL: Shared Secret Configuration ==========
        // This MUST match the value in Production Portal's appsettings.json:
        // "Sso": { "WPortalSharedSecret": "..." }
        // IMPORTANT: Use a strong, random 32+ character string
        // Generate with: new Random().Next().ToString() + new Random().Next().ToString() etc.
        private readonly string _sharedSecret = "YourSharedSecretWith_WPortal_Key123456789";

        // Production Portal redirect base URL
        private readonly string _productionPortalBaseUrl = "http://192.168.1.47:8530";

        /// <summary>
        /// Generate an SSO token for sending to Production Portal
        /// </summary>
        /// <param name="userId">User ID from WPortal authentication</param>
        /// <param name="userRole">User's role (e.g., "user", "admin")</param>
        /// <returns>Signed JWT token</returns>
        public string GenerateSsoToken(string userId, string userRole = "user")
        {
            try
            {
                // Create signing key from shared secret
                var securityKey = new SymmetricSecurityKey(
                    Encoding.UTF8.GetBytes(_sharedSecret));
                var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

                // Define token claims
                var claims = new[]
                {
                    // User identifier - REQUIRED
                    new Claim(ClaimTypes.NameIdentifier, userId),
                    
                    // User role - OPTIONAL but recommended
                    new Claim(ClaimTypes.Role, userRole),
                    
                    // Issued at timestamp
                    new Claim("iat", DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString()),
                };

                // Create and sign token
                var token = new JwtSecurityToken(
                    issuer: "WPortal",                          // Must match Production Portal config
                    claims: claims,
                    expires: DateTime.UtcNow.AddMinutes(5),    // Short expiry (5 minutes)
                    signingCredentials: credentials
                );

                var tokenHandler = new JwtSecurityTokenHandler();
                return tokenHandler.WriteToken(token);
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine($"[SSO] Token generation failed: {ex.Message}");
                throw new InvalidOperationException("Failed to generate SSO token", ex);
            }
        }

        /// <summary>
        /// Generate the complete redirect URL to Production Portal with SSO token
        /// </summary>
        /// <param name="userId">Authenticated user's ID from WPortal</param>
        /// <param name="userRole">User's role</param>
        /// <param name="redirectTo">Where to redirect after authentication (default: /dashboard)</param>
        /// <returns>Complete URL to redirect browser to</returns>
        public string GenerateProductionPortalRedirectUrl(
            string userId,
            string userRole = "user",
            string redirectTo = "/dashboard")
        {
            try
            {
                // Generate SSO token
                var ssoToken = GenerateSsoToken(userId, userRole);

                // Build redirect URL
                var uriBuilder = new UriBuilder(_productionPortalBaseUrl)
                {
                    Path = "/sso-login"
                };

                // Add query parameters
                var query = System.Web.HttpUtility.ParseQueryString(string.Empty);
                query["sso_token"] = ssoToken;
                query["redirect_to"] = redirectTo;
                uriBuilder.Query = query.ToString();

                var redirectUrl = uriBuilder.Uri.ToString();
                
                System.Diagnostics.Debug.WriteLine($"[SSO] Generated redirect URL for user: {userId}");
                
                return redirectUrl;
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine($"[SSO] Failed to generate redirect URL: {ex.Message}");
                throw new InvalidOperationException("Failed to generate Production Portal redirect URL", ex);
            }
        }
    }
}
```

---

### Step 2: Add Configuration to appsettings.json

Add these settings to your WPortal's `appsettings.json`:

```json
{
  "Sso": {
    "Enabled": true,
    "ProductionPortalBaseUrl": "http://192.168.1.47:8530",
    "SharedSecret": "YourSharedSecretWith_WPortal_Key123456789",
    "TokenExpiryMinutes": 5,
    "LogSsoEvents": true
  }
}
```

---

### Step 3: Register Service in Dependency Injection

In your WPortal's `Startup.cs` or `Program.cs`:

```csharp
// Add to service collection
services.AddScoped<SsoTokenGenerator>();
```

---

### Step 4: Handle Production Module Click in Your Controller

In your WPortal menu/module handler (e.g., `MenuController.cs`):

```csharp
using WPortal.Services;
using System;

namespace WPortal.Controllers
{
    public class MenuController : Controller
    {
        private readonly SsoTokenGenerator _ssoGenerator;
        private readonly IConfiguration _configuration;
        private readonly ILogger<MenuController> _logger;

        public MenuController(
            SsoTokenGenerator ssoGenerator,
            IConfiguration configuration,
            ILogger<MenuController> logger)
        {
            _ssoGenerator = ssoGenerator;
            _configuration = configuration;
            _logger = logger;
        }

        /// <summary>
        /// Handle Production Module menu item click
        /// Generates SSO token and redirects to Production Portal
        /// </summary>
        [HttpGet]
        public IActionResult LaunchProductionModule()
        {
            try
            {
                // Get current user from authentication
                var userId = User.Identity?.Name;
                if (string.IsNullOrWhiteSpace(userId))
                {
                    _logger.LogWarning("[SSO] Launch failed - user not authenticated");
                    return Unauthorized("User not authenticated");
                }

                // Get user role (adjust based on your role claim name)
                var userRole = User.FindFirst("role")?.Value ?? "user";

                _logger.LogInformation($"[SSO] Launching Production Module for user: {userId}");

                // Generate redirect URL with SSO token
                var redirectUrl = _ssoGenerator.GenerateProductionPortalRedirectUrl(
                    userId: userId,
                    userRole: userRole,
                    redirectTo: "/dashboard"
                );

                // Log the event
                _logger.LogInformation($"[SSO] Redirecting to Production Portal: {userId}");

                // Redirect user to Production Portal with SSO token
                return Redirect(redirectUrl);
            }
            catch (Exception ex)
            {
                _logger.LogError($"[SSO] Failed to launch Production Module: {ex.Message}");
                return BadRequest("Failed to launch Production Module. Please try again.");
            }
        }

        /// <summary>
        /// Alternative: Get SSO token without redirect (for AJAX/SPA scenarios)
        /// </summary>
        [HttpPost]
        [Route("api/sso/get-token")]
        public IActionResult GetSsoToken()
        {
            try
            {
                var userId = User.Identity?.Name;
                if (string.IsNullOrWhiteSpace(userId))
                {
                    return Unauthorized("User not authenticated");
                }

                var userRole = User.FindFirst("role")?.Value ?? "user";
                var token = _ssoGenerator.GenerateSsoToken(userId, userRole);

                return Ok(new
                {
                    token = token,
                    expiresInSeconds = 300,  // 5 minutes
                    userId = userId,
                    role = userRole
                });
            }
            catch (Exception ex)
            {
                _logger.LogError($"[SSO] Failed to get token: {ex.Message}");
                return StatusCode(500, "Failed to generate SSO token");
            }
        }
    }
}
```

---

### Step 5: Update Menu/Navigation to Call SSO

In your WPortal menu/navigation (e.g., `Menu.cshtml` or your menu component):

**Option A: Direct Link (Server-side redirect)**
```html
<a href="@Url.Action("LaunchProductionModule", "Menu")" 
   class="btn btn-primary">
    Production Module
</a>
```

**Option B: JavaScript (for SPA/AJAX scenarios)**
```javascript
// When user clicks Production Module
async function launchProductionModule() {
    try {
        // Get SSO token from backend
        const response = await fetch('/api/sso/get-token', { method: 'POST' });
        const data = await response.json();

        if (data.token) {
            // Build redirect URL
            const redirectUrl = `http://192.168.1.47:8530/sso-login?sso_token=${data.token}&redirect_to=/dashboard`;
            
            // Redirect user
            window.location.href = redirectUrl;
        }
    } catch (error) {
        console.error('Failed to launch Production Module:', error);
        alert('Failed to launch Production Module');
    }
}
```

---

## Security Checklist for WPortal

- [ ] **Shared Secret**: Use a strong 32+ character random string
- [ ] **HTTPS**: Ensure production environment uses HTTPS for all SSO URLs
- [ ] **Token Expiry**: Keep token expiry short (5 minutes recommended)
- [ ] **Logging**: Enable and monitor SSO events in logs
- [ ] **User Validation**: Always validate user is authenticated before generating SSO token
- [ ] **Error Handling**: Don't expose token generation errors to users
- [ ] **Shared Secret Distribution**: Share secret securely with Production Portal team
- [ ] **Regular Updates**: Rotate shared secret periodically

---

## Troubleshooting

### Token Not Being Generated
- Verify user is authenticated (`User.Identity?.Name` is not null)
- Check shared secret is configured correctly
- Review application logs for exceptions

### Redirect Not Working
- Verify Production Portal base URL is correct
- Check browser console for errors
- Enable network tracing to see HTTP requests

### Token Validation Fails in Production Portal
- **Most common cause**: Shared secret mismatch
- Verify exact shared secret string matches between systems
- Ensure no extra spaces or characters
- Check issuer name is exactly "WPortal"

### User Still Sees Login Page
- Check Production Portal logs for token validation errors
- Verify Production Portal backend received the SSO token
- Ensure token hasn't expired (5 minute window)

---

## Testing SSO Locally

### Manual Test in Browser Console
```javascript
// In Production Portal browser console after receiving SSO request
SsoHandler.debugLogCurrentParams();  // See what was received

// Check localStorage after successful login
localStorage.getItem('token');
localStorage.getItem('userId');
localStorage.getItem('role');
```

### Using Postman/curl
```bash
# First, get token from WPortal
curl -X POST http://localhost:5000/api/sso/get-token \
  -H "Authorization: Bearer YOUR_WPORTAL_TOKEN"

# Response will include:
# { "token": "eyJhbGc...", "expiresInSeconds": 300, "userId": "user1", "role": "user" }

# Then test in Production Portal
curl -X POST http://192.168.1.47:8531/api/auth/sso-authenticate \
  -H "Content-Type: application/json" \
  -d '{"token": "eyJhbGc..."}'
```

---

## Files Modified/Created

- ✅ Created: `Services/SsoTokenGenerator.cs`
- ✅ Updated: `appsettings.json` - Add SSO section
- ✅ Updated: `Startup.cs` or `Program.cs` - Register service
- ✅ Updated: Menu controller - Add production module launch handler
- ✅ Updated: Menu/navigation view - Add button/link

---

## Next Steps

1. **Coordinate**: Share this implementation plan with your WPortal team
2. **Implement**: WPortal team implements token generation
3. **Test**: Test SSO flow in development environment
4. **Deploy**: Deploy to staging/production with proper shared secret management
5. **Monitor**: Monitor SSO logs for any issues
6. **Document**: Document procedure for support team

---

## Support Contact

For questions about SSO integration:
- **Production Portal**: Technical implementation on Production Portal side
- **WPortal**: Token generation and redirect mechanism on WPortal side
- **Database**: Ensure both systems can query user information as needed
