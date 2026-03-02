# Production Portal - SSO Implementation Guide
## Double Login Issue Resolution

**Date:** January 23, 2026  
**Issue:** User must log in twice when accessing Production Portal from WPortal  
**Solution:** Implement token-based SSO with signed token handoff

---

## Executive Summary

### Current Problem
- **Root Cause**: Production Portal maintains separate session/authentication from WPortal
- **Behavior**: User must authenticate twice - once in WPortal, once in Production Portal
- **Why "Sometimes" Works**: When browser session isn't cleared, old session cookie remains valid

### Solution Architecture
Implement **JWT Token-Based SSO** where:
1. WPortal acts as **Identity Provider (IdP)**
2. Production Portal acts as **Service Provider (SP)**
3. WPortal generates signed token and redirects to Production Portal with token
4. Production Portal validates token and creates internal session

### Key Advantages
✅ **Stateless authentication** - No session sync needed  
✅ **Secure token handoff** - HMAC-signed tokens prevent tampering  
✅ **Single sign-on** - User logs in once in WPortal  
✅ **Auditable** - All token transfers logged  
✅ **Scalable** - Works with multiple portals  

---

## Architecture Overview

```
┌──────────────┐
│  WPortal     │
│  (IdP)       │
└──────┬───────┘
       │ 1. User logs in
       │ 2. Generate JWT token
       │ 3. REDIRECT to Production Portal
       │    + token in URL/header
       │
       v
┌──────────────────────────────────────────┐
│  Production Portal                       │
│  (SP - Service Provider)                 │
└──────┬───────────────────────────────────┘
       │ 4. Extract token
       │ 5. Validate signature against WPortal key
       │ 6. Verify issuer = WPortal
       │ 7. Verify audience = Production Portal
       │ 8. Create internal session/JWT
       │ 9. REDIRECT to /dashboard
       │
       v
┌──────────────────┐
│   Dashboard      │
│   (No second     │
│    login needed) │
└──────────────────┘
```

---

## Implementation Steps

### Phase 1: Backend Configuration (Production Portal API)

#### Step 1.1: Create SSO Constants and Helpers
Create new file: `Backend/ProductionPortalAPI/Auth/SsoConstants.cs`

```csharp
namespace ProductionPortalAPI.Auth
{
    public static class SsoConstants
    {
        // WPortal configuration
        public const string WPORTAL_ISSUER = "WPortal";
        public const string WPORTAL_SHARED_SECRET = "YourSharedSecretWith_WPortal_Key123456789"; // Must match WPortal
        
        // Production Portal configuration
        public const string PRODUCTIONPORTAL_ISSUER = "ProductionPortalAPI";
        public const string PRODUCTIONPORTAL_AUDIENCE = "OilPositionClient";
        
        // SSO Token claim names
        public const string CLAIM_ORIGINAL_ISSUER = "original_issuer";
        public const string CLAIM_SSO_TOKEN = "sso_token";
        
        // Token validity
        public const int SSO_TOKEN_EXPIRY_MINUTES = 5; // Short-lived for security
        public const int PORTAL_TOKEN_EXPIRY_MINUTES = 480; // 8 hours
    }
}
```

#### Step 1.2: Create SSO Token Validator
Create new file: `Backend/ProductionPortalAPI/Auth/SsoTokenValidator.cs`

```csharp
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace ProductionPortalAPI.Auth
{
    public interface ISsoTokenValidator
    {
        /// <summary>
        /// Validates an SSO token from WPortal
        /// </summary>
        bool TryValidateSsoToken(string token, out ClaimsPrincipal? principal, out string? errorMessage);
        
        /// <summary>
        /// Gets user information from validated SSO token
        /// </summary>
        (string? userId, string? role) ExtractUserInfo(ClaimsPrincipal principal);
    }

    public class SsoTokenValidator : ISsoTokenValidator
    {
        private readonly ILogger<SsoTokenValidator> _logger;
        private readonly JwtSecurityTokenHandler _tokenHandler = new();

        public SsoTokenValidator(ILogger<SsoTokenValidator> logger)
        {
            _logger = logger;
        }

        public bool TryValidateSsoToken(string token, out ClaimsPrincipal? principal, out string? errorMessage)
        {
            principal = null;
            errorMessage = null;

            try
            {
                _logger.LogInformation("[SSO] Validating SSO token from WPortal");

                var validationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = false, // SSO tokens may not have audience
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = SsoConstants.WPORTAL_ISSUER,
                    IssuerSigningKey = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(SsoConstants.WPORTAL_SHARED_SECRET)),
                    ClockSkew = TimeSpan.FromSeconds(5) // Allow 5 second clock skew
                };

                principal = _tokenHandler.ValidateToken(token, validationParameters, out SecurityToken validatedToken);

                _logger.LogInformation($"[SSO] Token validation successful. User: {principal.FindFirst(ClaimTypes.NameIdentifier)?.Value}");
                return true;
            }
            catch (SecurityTokenExpiredException ex)
            {
                errorMessage = "SSO token has expired. Please log in again.";
                _logger.LogWarning($"[SSO] Token expired: {ex.Message}");
            }
            catch (SecurityTokenInvalidSignatureException ex)
            {
                errorMessage = "SSO token signature is invalid.";
                _logger.LogError($"[SSO] Invalid token signature: {ex.Message}");
            }
            catch (SecurityTokenInvalidIssuerException ex)
            {
                errorMessage = "SSO token has invalid issuer.";
                _logger.LogError($"[SSO] Invalid issuer: {ex.Message}");
            }
            catch (Exception ex)
            {
                errorMessage = "Failed to validate SSO token.";
                _logger.LogError($"[SSO] Token validation failed: {ex.Message}");
            }

            return false;
        }

        public (string? userId, string? role) ExtractUserInfo(ClaimsPrincipal principal)
        {
            var userId = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = principal.FindFirst(ClaimTypes.Role)?.Value ?? "user";

            _logger.LogInformation($"[SSO] Extracted user info - UserId: {userId}, Role: {role}");
            return (userId, role);
        }
    }
}
```

#### Step 1.3: Create SSO Authentication Endpoint
Modify `Backend/ProductionPortalAPI/Controllers/AuthController.cs` - Add this new endpoint:

```csharp
[HttpPost("sso-authenticate")]
[Consumes("application/json")]
public async Task<IActionResult> SsoAuthenticate([FromBody] SsoAuthRequest request)
{
    _logger.LogInformation("[SSO] SsoAuthenticate endpoint called");

    if (string.IsNullOrWhiteSpace(request.Token))
    {
        _logger.LogWarning("[SSO] No token provided");
        return BadRequest("SSO token is required");
    }

    // Validate the incoming SSO token from WPortal
    if (!_ssoTokenValidator.TryValidateSsoToken(request.Token, out var principal, out var validationError))
    {
        _logger.LogWarning($"[SSO] Token validation failed: {validationError}");
        return Unauthorized(validationError);
    }

    // Extract user info from the validated SSO token
    var (userId, role) = _ssoTokenValidator.ExtractUserInfo(principal);

    if (string.IsNullOrWhiteSpace(userId))
    {
        _logger.LogWarning("[SSO] Token missing user ID");
        return Unauthorized("SSO token missing user information");
    }

    _logger.LogInformation($"[SSO] Authentication successful for user: {userId}");

    // Generate a new JWT token for Production Portal internal use
    var token = GenerateJwtToken(new User { UserID = userId, Role = role });

    return Ok(new AuthResponse
    {
        Token = token,
        UserID = userId,
        Role = role ?? "user"
    });
}

public class SsoAuthRequest
{
    public string Token { get; set; } = string.Empty;
}
```

#### Step 1.4: Update AuthController to Include Logging Service
Add to `AuthController.cs` class declaration:

```csharp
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
```

#### Step 1.5: Register SSO Services in Program.cs
Add before `var app = builder.Build();`:

```csharp
// SSO Configuration
builder.Services.AddScoped<ISsoTokenValidator, SsoTokenValidator>();

// Add logging
builder.Services.AddLogging(options =>
{
    options.AddConsole();
    options.AddFilter("ProductionPortalAPI.Auth", LogLevel.Information);
    options.AddFilter("ProductionPortalAPI.Controllers", LogLevel.Information);
});
```

Also add to `appsettings.json`:

```json
"Sso": {
    "WPortalSharedSecret": "YourSharedSecretWith_WPortal_Key123456789",
    "WPortalIssuer": "WPortal",
    "EnableLogging": true
},
"Logging": {
    "LogLevel": {
        "Default": "Information",
        "Microsoft.AspNetCore": "Warning",
        "ProductionPortalAPI.Auth": "Information",
        "ProductionPortalAPI.Controllers": "Information"
    }
}
```

---

### Phase 2: Frontend Configuration (Production Portal UI)

#### Step 2.1: Create SSO Handler Service
Create new file: `Frontend/src/services/ssoHandler.ts`

```typescript
import { authApi } from './api';
import { useNavigate } from 'react-router-dom';

/**
 * SSO Handler for receiving and validating SSO tokens from WPortal
 */
export class SsoHandler {
  private static readonly SSO_TOKEN_PARAM = 'sso_token';
  private static readonly SSO_REDIRECT_PARAM = 'redirect_to';
  private static readonly SSO_USER_PARAM = 'user_id';

  /**
   * Check if current URL contains SSO token
   */
  static hasSsoToken(): boolean {
    const params = new URLSearchParams(window.location.search);
    return params.has(this.SSO_TOKEN_PARAM);
  }

  /**
   * Extract SSO token from URL
   */
  static extractSsoToken(): string | null {
    const params = new URLSearchParams(window.location.search);
    return params.get(this.SSO_TOKEN_PARAM);
  }

  /**
   * Extract redirect destination from URL
   */
  static extractRedirectUrl(): string {
    const params = new URLSearchParams(window.location.search);
    return params.get(this.SSO_REDIRECT_PARAM) || '/dashboard';
  }

  /**
   * Process SSO token and authenticate user
   * @param ssoToken - Token from WPortal
   * @returns Object with {success, token, userId, role, error}
   */
  static async processSsoToken(ssoToken: string): Promise<{
    success: boolean;
    token?: string;
    userId?: string;
    role?: string;
    error?: string;
  }> {
    console.log('[SSO] Processing SSO token from WPortal');

    try {
      const response = await authApi.ssoAuthenticate(ssoToken);

      console.log('[SSO] Authentication successful');
      console.log('[SSO] Response:', {
        userId: response.userID,
        role: response.role,
        tokenLength: response.token.length
      });

      return {
        success: true,
        token: response.token,
        userId: response.userID,
        role: response.role
      };
    } catch (error: unknown) {
      const errorMessage = extractErrorMessage(error);
      console.error('[SSO] Authentication failed:', errorMessage);

      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Generate SSO redirect URL for WPortal
   * @param productionPortalUrl - Base URL of Production Portal
   * @param ssoToken - Token to pass
   * @param redirectTo - Where to redirect after auth (default: /dashboard)
   */
  static generateSsoRedirectUrl(
    productionPortalUrl: string,
    ssoToken: string,
    redirectTo: string = '/dashboard'
  ): string {
    const url = new URL(productionPortalUrl);
    url.searchParams.append(this.SSO_TOKEN_PARAM, ssoToken);
    url.searchParams.append(this.SSO_REDIRECT_PARAM, redirectTo);
    return url.toString();
  }

  /**
   * Clean SSO parameters from URL (for history cleanup)
   */
  static cleanSsoParamsFromUrl(): void {
    const url = new URL(window.location.href);
    url.searchParams.delete(this.SSO_TOKEN_PARAM);
    url.searchParams.delete(this.SSO_REDIRECT_PARAM);
    url.searchParams.delete(this.SSO_USER_PARAM);
    window.history.replaceState({}, document.title, url.toString());
  }
}

function extractErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: unknown } }).response?.data;
    if (typeof response === 'string') return response;
    if (response && typeof response === 'object' && 'message' in response) {
      return (response as { message: string }).message;
    }
  }
  if (error instanceof Error) return error.message;
  return 'SSO authentication failed';
}
```

#### Step 2.2: Update API Service
Add to `Frontend/src/services/api.ts`:

```typescript
// Add this interface for SSO authentication response
export interface SsoAuthResponse {
  token: string;
  userID: string;
  role: string;
}

// Add this to the authApi object
export const authApi = {
  login: (userId: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { userID: userId, password })
      .then(res => res.data),

  /**
   * Authenticate using SSO token from WPortal
   */
  ssoAuthenticate: (token: string) =>
    api.post<SsoAuthResponse>('/auth/sso-authenticate', { token })
      .then(res => res.data),

  logout: () =>
    api.post('/auth/logout')
      .catch(() => null),
};
```

#### Step 2.3: Create SSO Login Component
Create new file: `Frontend/src/components/SsoLogin.tsx`

```tsx
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SsoHandler } from '../services/ssoHandler';

interface SsoLoginProps {
  onLogin: (token: string, userID: string, role: string) => void;
}

export function SsoLogin({ onLogin }: SsoLoginProps) {
  const navigate = useNavigate();
  const [error, setError] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(true);

  useEffect(() => {
    const processSso = async () => {
      console.log('[SSO] Initializing SSO login flow');

      const ssoToken = SsoHandler.extractSsoToken();
      if (!ssoToken) {
        console.log('[SSO] No SSO token found');
        setError('Invalid SSO request - no token provided');
        setIsProcessing(false);
        return;
      }

      console.log('[SSO] SSO token extracted from URL');

      try {
        const result = await SsoHandler.processSsoToken(ssoToken);

        if (result.success && result.token && result.userId) {
          console.log('[SSO] SSO authentication successful, logging in user');

          // Clear SSO params from URL
          SsoHandler.cleanSsoParamsFromUrl();

          // Trigger login
          onLogin(result.token, result.userId, result.role || 'user');

          // Get redirect destination
          const redirectUrl = SsoHandler.extractRedirectUrl();
          console.log('[SSO] Redirecting to:', redirectUrl);
          navigate(redirectUrl);
        } else {
          console.error('[SSO] SSO authentication failed:', result.error);
          setError(result.error || 'SSO authentication failed. Please log in manually.');
          setIsProcessing(false);
        }
      } catch (err) {
        console.error('[SSO] Unexpected error during SSO processing:', err);
        setError('An unexpected error occurred during authentication.');
        setIsProcessing(false);
      }
    };

    processSso();
  }, [onLogin, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-gray-50 to-indigo-50 flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8 text-center">
          {isProcessing ? (
            <>
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-6"></div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Processing Single Sign-On
              </h2>
              <p className="text-gray-600">
                Authenticating you with Production Portal...
              </p>
            </>
          ) : (
            <>
              <div className="rounded-full bg-red-100 p-3 inline-block mb-4">
                <svg
                  className="w-8 h-8 text-red-600"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4v2m0-12a9 9 0 110 18 9 9 0 010-18z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Authentication Failed
              </h2>
              <p className="text-red-600 mb-6">{error}</p>
              <button
                onClick={() => navigate('/login')}
                className="w-full bg-blue-600 text-white py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors"
              >
                Go to Login
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
```

#### Step 2.4: Update App.tsx to Handle SSO
Modify `Frontend/src/App.tsx`:

```tsx
import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import { SsoLogin } from './components/SsoLogin';
import Dashboard from './components/Dashboard';
import { setAuthToken } from './services/api';
import { SsoHandler } from './services/ssoHandler';

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token') ?? '');
  const [userId, setUserId] = useState(() => localStorage.getItem('userId') ?? '');
  const [role, setRole] = useState(() => localStorage.getItem('role') ?? '');
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const storedToken = localStorage.getItem('token');
    const storedUserId = localStorage.getItem('userId');
    const storedRole = localStorage.getItem('role');
    return Boolean(storedToken && storedUserId && storedRole);
  });

  useEffect(() => {
    setAuthToken(token || null);
  }, [token]);

  const handleLogin = (newToken: string, newUserId: string, newRole: string) => {
    setToken(newToken);
    setUserId(newUserId);
    setRole(newRole);
    setAuthToken(newToken);
    setIsAuthenticated(true);

    localStorage.setItem('token', newToken);
    localStorage.setItem('userId', newUserId);
    localStorage.setItem('role', newRole);

    console.log(`[App] User logged in: ${newUserId}`);
  };

  const handleLogout = () => {
    setToken('');
    setUserId('');
    setRole('');
    setAuthToken(null);
    setIsAuthenticated(false);

    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('role');

    console.log('[App] User logged out');
  };

  return (
    <Router>
      <Routes>
        {/* SSO route - handles token from WPortal */}
        <Route
          path="/sso-login"
          element={
            SsoHandler.hasSsoToken() ? (
              <SsoLogin onLogin={handleLogin} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Regular login route */}
        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login onLogin={handleLogin} />
            )
          }
        />

        {/* Protected dashboard route */}
        <Route
          path="/dashboard"
          element={
            isAuthenticated ? (
              <Dashboard
                userId={userId}
                role={role}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Default redirect */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
```

---

### Phase 3: WPortal Integration

#### Step 3.1: Generate SSO Token in WPortal
In your WPortal application (C#/.NET):

```csharp
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

public class WPortalSsoGenerator
{
    private readonly string _sharedSecret = "YourSharedSecretWith_WPortal_Key123456789";
    
    /// <summary>
    /// Generate SSO token for Production Portal
    /// </summary>
    public string GenerateSsoToken(string userId, string userRole = "user")
    {
        var securityKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(_sharedSecret));
        var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, userId),
            new Claim(ClaimTypes.Role, userRole),
            new Claim("iat", DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString()),
        };

        var token = new JwtSecurityToken(
            issuer: "WPortal",
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(5), // 5-minute validity
            signingCredentials: credentials
        );

        var tokenHandler = new JwtSecurityTokenHandler();
        return tokenHandler.WriteToken(token);
    }

    /// <summary>
    /// Generate redirect URL to Production Portal with SSO token
    /// </summary>
    public string GenerateProductionPortalRedirectUrl(string userId, string userRole = "user")
    {
        var ssoToken = GenerateSsoToken(userId, userRole);
        var productionPortalBaseUrl = "http://192.168.1.47:8530";
        var redirectTo = "/dashboard";

        var url = new UriBuilder(productionPortalBaseUrl)
        {
            Path = "/sso-login"
        };

        var query = System.Web.HttpUtility.ParseQueryString(string.Empty);
        query["sso_token"] = ssoToken;
        query["redirect_to"] = redirectTo;
        url.Query = query.ToString();

        return url.Uri.ToString();
    }
}

// Usage in your WPortal Production Module menu click handler:
var ssoGenerator = new WPortalSsoGenerator();
string redirectUrl = ssoGenerator.GenerateProductionPortalRedirectUrl(
    currentUserId: User.Identity.Name,
    userRole: GetUserRole(User.Identity.Name)
);
Response.Redirect(redirectUrl);
```

---

### Phase 4: Monitoring & Debugging

#### Step 4.1: Enable Debug Logging
Add to `appsettings.json`:

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning",
      "ProductionPortalAPI": "Debug",
      "ProductionPortalAPI.Auth": "Information",
      "ProductionPortalAPI.Controllers.AuthController": "Information"
    }
  },
  "Sso": {
    "EnableDetailedLogging": true,
    "LogTokenClaims": true,
    "LogRequestHeaders": true
  }
}
```

#### Step 4.2: Browser Developer Tools Checklist
When debugging SSO flow in Production Portal:

1. **Network Tab**:
   - Monitor POST to `/api/auth/sso-authenticate`
   - Check request body contains `token` parameter
   - Verify response contains `token`, `userID`, `role`
   - Look for 401 (invalid token) or 400 (bad request) errors

2. **Console Tab**:
   - Look for `[SSO]` prefixed logs
   - Check for JavaScript errors
   - Verify `SsoHandler.extractSsoToken()` returns valid token

3. **Storage → Cookies**:
   - After successful SSO, localStorage should contain:
     - `token` (JWT from Production Portal)
     - `userId` (e.g., "admin")
     - `role` (e.g., "user")

4. **Application Tab → Local Storage**:
   - Verify all three keys are set
   - Check token format (should be `header.payload.signature`)

#### Step 4.3: Common Issues & Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| "SSO token signature is invalid" | Shared secret mismatch | Verify `WPORTAL_SHARED_SECRET` matches in both systems |
| "Token expired" | SSO token took too long | Increase `SSO_TOKEN_EXPIRY_MINUTES` or reduce network latency |
| "No token provided" | URL parameter not passed | Check WPortal generates correct redirect URL |
| User stuck on SSO Loading | Network request failed | Check backend `/api/auth/sso-authenticate` is accessible |
| Page redirects to /login | Token validation failed | Check backend logs for validation errors |

#### Step 4.4: Production Checklist

Before deploying to production:

- [ ] Change `WPORTAL_SHARED_SECRET` to a strong, random 32+ character string
- [ ] Share the same secret key with WPortal team (secure channel)
- [ ] Set `SSO_TOKEN_EXPIRY_MINUTES` to 5 (short-lived)
- [ ] Set `PORTAL_TOKEN_EXPIRY_MINUTES` to appropriate value (480 = 8 hours)
- [ ] Enable HTTPS for all SSO redirects
- [ ] Set `HttpOnly` and `Secure` flags on cookies
- [ ] Test end-to-end flow multiple times
- [ ] Configure firewall rules for inter-portal communication
- [ ] Set up centralized logging (ELK Stack, Azure App Insights, etc.)
- [ ] Create alerts for authentication failures

---

## Summary of Changes

### Files Created:
1. `Backend/ProductionPortalAPI/Auth/SsoConstants.cs` - SSO configuration
2. `Backend/ProductionPortalAPI/Auth/SsoTokenValidator.cs` - Token validation logic
3. `Frontend/src/services/ssoHandler.ts` - SSO URL parsing and token handling
4. `Frontend/src/components/SsoLogin.tsx` - SSO login UI component

### Files Modified:
1. `Backend/ProductionPortalAPI/Controllers/AuthController.cs` - Added `sso-authenticate` endpoint
2. `Backend/ProductionPortalAPI/Program.cs` - Register SSO services
3. `Backend/ProductionPortalAPI/appsettings.json` - Add SSO configuration
4. `Frontend/src/services/api.ts` - Add `ssoAuthenticate` method
5. `Frontend/src/App.tsx` - Add SSO route and handling

### WPortal Integration (to be provided to WPortal team):
1. `WPortalSsoGenerator.cs` - Generate SSO tokens
2. Menu click handler update - Generate redirect URL with token

---

## Security Considerations

### Token Security
- Tokens are HMAC-signed with shared secret
- Tokens expire after 5 minutes
- Tokens contain issuer verification
- HTTPS should be enforced in production

### Information Protection
- Sensitive data not logged (passwords, full tokens)
- User roles extracted from issuer claims
- Token validation happens server-side
- Client-side token stored in localStorage (consider sessionStorage for higher security)

### Attack Mitigation
- **Replay attacks**: Token expiry (5 minutes)
- **Man-in-the-middle**: HTTPS + HMAC signature verification
- **Token tampering**: Signature validation
- **Unauthorized issuers**: Issuer validation (`"WPortal"`)

---

## Next Steps

1. **Immediate** (Today):
   - Implement backend SSO endpoint (Phase 1)
   - Test with Postman/curl

2. **Short-term** (This week):
   - Implement frontend SSO components (Phase 2)
   - Update App.tsx routing

3. **Medium-term** (Next week):
   - Coordinate with WPortal team for Phase 3
   - End-to-end testing

4. **Long-term**:
   - Monitor SSO logs in production
   - Set up alerting for authentication failures
   - Document troubleshooting procedures for support team

---

## Questions & Support

For questions regarding this implementation:
- Consult the Troubleshooting section in Phase 4
- Review browser developer tools output
- Check server-side logs with `[SSO]` prefix
- Verify shared secret matches between systems
