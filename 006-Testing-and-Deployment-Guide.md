# SSO Testing & Deployment Guide
## Production Portal - Single Sign-On Implementation

---

## Testing Phases

### Phase 1: Unit Testing (Before Integration)

#### Backend SSO Token Validator Tests

Create `Backend/ProductionPortalAPI/Tests/SsoTokenValidatorTests.cs`:

```csharp
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Xunit;
using Microsoft.IdentityModel.Tokens;
using ProductionPortalAPI.Auth;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Moq;

namespace ProductionPortalAPI.Tests
{
    public class SsoTokenValidatorTests
    {
        private readonly ISsoTokenValidator _validator;
        private readonly Mock<IConfiguration> _mockConfig;
        private readonly Mock<ILogger<SsoTokenValidator>> _mockLogger;

        public SsoTokenValidatorTests()
        {
            _mockConfig = new Mock<IConfiguration>();
            _mockLogger = new Mock<ILogger<SsoTokenValidator>>();
            
            // Setup default config values
            _mockConfig.Setup(x => x["Sso:WPortalSharedSecret"])
                .Returns(SsoConstants.WPORTAL_SHARED_SECRET);
            _mockConfig.Setup(x => x["Sso:WPortalIssuer"])
                .Returns(SsoConstants.WPORTAL_ISSUER);

            _validator = new SsoTokenValidator(_mockLogger.Object, _mockConfig.Object);
        }

        [Fact]
        public void ValidateSsoToken_WithValidToken_ReturnsTrue()
        {
            // Arrange
            var validToken = GenerateValidSsoToken("testuser", "user");

            // Act
            var result = _validator.TryValidateSsoToken(validToken, out var principal, out var error);

            // Assert
            Assert.True(result);
            Assert.Null(error);
            Assert.NotNull(principal);
        }

        [Fact]
        public void ValidateSsoToken_WithExpiredToken_ReturnsFalse()
        {
            // Arrange
            var expiredToken = GenerateExpiredSsoToken("testuser", "user");

            // Act
            var result = _validator.TryValidateSsoToken(expiredToken, out var principal, out var error);

            // Assert
            Assert.False(result);
            Assert.Contains("expired", error?.ToLower() ?? "");
        }

        [Fact]
        public void ValidateSsoToken_WithInvalidSignature_ReturnsFalse()
        {
            // Arrange
            var tokenWithWrongSecret = GenerateSsoTokenWithSecret("testuser", "user", "WrongSecret123456789");

            // Act
            var result = _validator.TryValidateSsoToken(tokenWithWrongSecret, out var principal, out var error);

            // Assert
            Assert.False(result);
            Assert.Contains("signature", error?.ToLower() ?? "");
        }

        [Fact]
        public void ExtractUserInfo_WithValidPrincipal_ReturnsUserIdAndRole()
        {
            // Arrange
            var validToken = GenerateValidSsoToken("john.doe", "admin");
            _validator.TryValidateSsoToken(validToken, out var principal, out _);

            // Act
            var (userId, role) = _validator.ExtractUserInfo(principal!);

            // Assert
            Assert.Equal("john.doe", userId);
            Assert.Equal("admin", role);
        }

        // Helper methods
        private string GenerateValidSsoToken(string userId, string role)
        {
            return GenerateSsoTokenWithSecret(userId, role, SsoConstants.WPORTAL_SHARED_SECRET);
        }

        private string GenerateSsoTokenWithSecret(string userId, string role, string secret)
        {
            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim(ClaimTypes.Role, role),
            };

            var token = new JwtSecurityToken(
                issuer: SsoConstants.WPORTAL_ISSUER,
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(5),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private string GenerateExpiredSsoToken(string userId, string role)
        {
            var securityKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(SsoConstants.WPORTAL_SHARED_SECRET));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim(ClaimTypes.Role, role),
            };

            var token = new JwtSecurityToken(
                issuer: SsoConstants.WPORTAL_ISSUER,
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(-5), // Already expired
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
```

#### Run Unit Tests
```bash
cd Backend/ProductionPortalAPI.Tests
dotnet test --verbosity detailed --logger "console;verbosity=detailed"
```

---

### Phase 2: Integration Testing (Endpoints)

#### Test SSO Authentication Endpoint

Create `Backend/ProductionPortalAPI/Tests/SsoAuthControllerTests.cs`:

```csharp
using Xunit;
using Microsoft.AspNetCore.Mvc.Testing;
using System.Net.Http.Json;
using System.IdentityModel.Tokens.Jwt;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using System.Security.Claims;

namespace ProductionPortalAPI.Tests
{
    public class SsoAuthControllerTests : IClassFixture<WebApplicationFactory<Program>>
    {
        private readonly HttpClient _client;
        private readonly WebApplicationFactory<Program> _factory;

        public SsoAuthControllerTests(WebApplicationFactory<Program> factory)
        {
            _factory = factory;
            _client = factory.CreateClient();
        }

        [Fact]
        public async Task SsoAuthenticate_WithValidToken_ReturnsOkWithToken()
        {
            // Arrange
            var validToken = GenerateValidSsoToken("testuser", "user");
            var request = new { token = validToken };

            // Act
            var response = await _client.PostAsJsonAsync("/api/auth/sso-authenticate", request);

            // Assert
            Assert.True(response.IsSuccessStatusCode);
            var result = await response.Content.ReadAsAsync<dynamic>();
            Assert.NotNull(result.token);
            Assert.Equal("testuser", (string)result.userID);
        }

        [Fact]
        public async Task SsoAuthenticate_WithNoToken_ReturnsBadRequest()
        {
            // Arrange
            var request = new { token = "" };

            // Act
            var response = await _client.PostAsJsonAsync("/api/auth/sso-authenticate", request);

            // Assert
            Assert.Equal(System.Net.HttpStatusCode.BadRequest, response.StatusCode);
        }

        [Fact]
        public async Task SsoAuthenticate_WithExpiredToken_ReturnsUnauthorized()
        {
            // Arrange
            var expiredToken = GenerateExpiredSsoToken("testuser", "user");
            var request = new { token = expiredToken };

            // Act
            var response = await _client.PostAsJsonAsync("/api/auth/sso-authenticate", request);

            // Assert
            Assert.Equal(System.Net.HttpStatusCode.Unauthorized, response.StatusCode);
        }

        // Helper: Generate valid SSO token
        private string GenerateValidSsoToken(string userId, string role)
        {
            var secret = "YourSharedSecretWith_WPortal_Key123456789";
            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim(ClaimTypes.Role, role),
            };

            var token = new JwtSecurityToken(
                issuer: "WPortal",
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(5),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private string GenerateExpiredSsoToken(string userId, string role)
        {
            var secret = "YourSharedSecretWith_WPortal_Key123456789";
            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim(ClaimTypes.Role, role),
            };

            var token = new JwtSecurityToken(
                issuer: "WPortal",
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(-5), // Expired
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
```

#### Run Integration Tests
```bash
cd Backend/ProductionPortalAPI
dotnet test --verbosity detailed
```

---

### Phase 3: End-to-End Testing (Manual)

#### Test 1: SSO Token Generation
**Procedure:**
1. Open [SSO Test Generator](test-sso-generator.html) (see below)
2. Enter user ID: `admin`
3. Enter role: `admin`
4. Click "Generate SSO Token"
5. Verify token format: `eyJhbGc...`

#### Test 2: SSO Authentication Endpoint
**Using curl:**
```bash
# Generate valid token
SSO_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Call SSO endpoint
curl -X POST http://192.168.1.47:8531/api/auth/sso-authenticate \
  -H "Content-Type: application/json" \
  -d "{\"token\": \"$SSO_TOKEN\"}"

# Expected response:
# {
#   "token": "eyJhbGc...",
#   "userID": "admin",
#   "role": "admin"
# }
```

#### Test 3: Full SSO Flow
**Procedure:**
1. Start Production Portal locally: `npm run dev` (frontend) + `dotnet run` (backend)
2. Navigate to: `http://localhost:5173/sso-login?sso_token=VALID_TOKEN`
3. Should see loading spinner briefly
4. Should redirect to `/dashboard`
5. Check localStorage for `token`, `userId`, `role`
6. Open browser DevTools → Network tab, verify `/api/auth/sso-authenticate` was called

#### Test 4: Error Scenarios
**Invalid Token:**
```
http://localhost:5173/sso-login?sso_token=invalid.token.here
```
Expected: Error page with "Token signature is invalid"

**Expired Token:**
Generate token with past expiration, then try SSO login
Expected: Error page with "SSO token has expired"

**No Token:**
```
http://localhost:5173/sso-login
```
Expected: Redirect to `/login` page

---

### Phase 4: Browser Debugging

#### Browser Console Logs

After SSO authentication, check console for:
```javascript
[SSO] SSO token extracted from URL, length: XXX
[SSO] Processing SSO token from WPortal
[SSO] API response received
[SSO] Authentication successful
[SSO] Current Parameters: {...}
```

#### Network Tab
1. Open DevTools → Network tab
2. Attempt SSO login
3. Look for POST request to `/api/auth/sso-authenticate`
4. **Request Body:**
   ```json
   {
     "token": "eyJhbGc..."
   }
   ```
5. **Response:**
   ```json
   {
     "token": "eyJhbGc...",
     "userID": "admin",
     "role": "admin"
   }
   ```

#### Application/Storage Tab
1. After successful login, check `localStorage`:
   - Key: `token` → JWT token
   - Key: `userId` → "admin"
   - Key: `role` → "admin"

---

## Deployment Checklist

### Pre-Deployment

- [ ] **Code Review**: Review all SSO changes
- [ ] **Unit Tests**: All tests pass (`dotnet test`)
- [ ] **Build**: Both backend and frontend build successfully
- [ ] **No Errors**: No compilation warnings or errors
- [ ] **Configuration**: Review all settings in appsettings.json
- [ ] **Secrets**: Ensure shared secret is strong and secure

### Deployment to Staging

#### Backend Deployment
```bash
cd Backend/ProductionPortalAPI

# Build
dotnet build -c Release

# Publish
dotnet publish -c Release -o ./publish

# Copy to staging server
# Deploy to IIS or app service
```

#### Frontend Deployment
```bash
cd Frontend

# Build
npm run build

# Output in: dist/

# Copy to staging web server
```

#### Post-Deployment Validation
- [ ] API endpoint accessible: `GET /api/auth/login` returns 200
- [ ] SSO endpoint accessible: `POST /api/auth/sso-authenticate` returns 400 (no token)
- [ ] Logs flowing: Check application logs for SSO entries
- [ ] CORS configured: Can make cross-origin requests if needed

### Deployment to Production

#### Step 1: Backup
```bash
# Backup current production
# Backup database
# Document current version
```

#### Step 2: Deploy Backend
```bash
# Follow same steps as staging
# Verify with health checks
# Monitor logs for errors
```

#### Step 3: Deploy Frontend
```bash
# Deploy new frontend build
# Clear CDN cache if applicable
# Test in production
```

#### Step 4: Coordinate with WPortal Team
- [ ] Confirm shared secret matches
- [ ] Verify WPortal team has deployed SSO token generator
- [ ] Test Production Module → Production Portal flow
- [ ] Monitor logs for any authentication failures

#### Step 5: Monitor
- [ ] First hour: Monitor every 5 minutes
- [ ] First day: Monitor every 30 minutes
- [ ] After 24 hours: Monitor daily
- [ ] Watch for SSO token validation errors
- [ ] Track authentication success/failure rates

---

## Production Monitoring

### Key Metrics to Monitor

1. **SSO Token Validation Success Rate**
   ```
   Successful validations / Total validation attempts
   Target: >99%
   ```

2. **Token Generation Time**
   ```
   Average time to generate token on WPortal side
   Target: <100ms
   ```

3. **Authentication Latency**
   ```
   Time from POST to /api/auth/sso-authenticate to response
   Target: <500ms
   ```

4. **Error Rates**
   ```
   Track: Invalid signature, Expired tokens, Invalid issuer
   Alert if any type exceeds 1% of attempts
   ```

### Log Queries

Using Application Insights or similar:

```kusto
// SSO authentication success rate
traces
| where message contains "[SSO]" and message contains "successful"
| summarize count() by bin(timestamp, 1h)

// SSO authentication failures
traces
| where message contains "[SSO]" and message contains "failed"
| summarize count() by tostring(parse_json(customDimensions)["ErrorType"])

// Authentication latency
customMetrics
| where name == "SsoAuthenticationLatency"
| summarize avg(value), max(value), pct(value, 95) by bin(timestamp, 1h)
```

### Alerts to Configure

1. **SSO Endpoint Down**
   - Condition: Consecutive 503 responses from `/api/auth/sso-authenticate`
   - Action: Page on-call engineer

2. **High Failure Rate**
   - Condition: >5% of SSO authentications failing
   - Action: Alert ops team, check logs for "invalid signature"

3. **Expired Token Usage**
   - Condition: More than 10 expired token errors in 5 minutes
   - Action: Check if WPortal-Production Portal time sync is off

4. **Unknown Issuer**
   - Condition: Tokens received from non-WPortal issuer
   - Action: Security alert, investigate

---

## Rollback Plan

If SSO deployment causes issues:

### Immediate (Within 5 minutes)
1. Keep old database backups
2. Revert frontend to previous version
3. Restart backend service with old code

### Procedure
```bash
# Revert backend
dotnet publish -c Release -o ./publish
# (from last known-good commit)

# Revert frontend
# Deploy old build from previous day

# Clear browser cache on user machines if needed
```

### Validation After Rollback
- [ ] Regular login works: `/login` page loads
- [ ] Dashboard accessible with regular authentication
- [ ] No errors in application logs
- [ ] Users can access portal normally

---

## Support & Troubleshooting

### Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| Shared secret mismatch | Config not synced | Verify exact string matches in both systems |
| Token always expires | Clock skew | Sync server time between systems (NTP) |
| CORS errors | Not configured | Add Production Portal to CORS allow-list |
| 404 on `/sso-login` | Route not registered | Verify App.tsx has SSO route |
| localStorage empty | Session storage used | Check browser storage settings |

### Getting Help

- Check browser console (F12) for JavaScript errors
- Review backend logs (Application Insights/Event Viewer)
- Verify shared secret configuration
- Check network requests in DevTools
- Contact ops team if deployment issues

---

## Quick Reference Commands

```bash
# Build both projects
cd Backend/ProductionPortalAPI && dotnet build
cd ../../Frontend && npm run build

# Run tests
dotnet test --verbosity detailed

# Local development (production)
cd Backend/ProductionPortalAPI && dotnet run
cd ../../Frontend && npm run dev

# Publish for deployment
dotnet publish -c Release -o ./publish

# Check logs (Windows)
Get-EventLog -LogName Application -Source "ProductionPortalAPI" -Newest 100

# Monitor in real-time
dotnet run --configuration Release | Select-String -Pattern "\[SSO\]"
```

---

## Sign-Off Checklist

- [ ] Code reviewed and approved
- [ ] All tests passing
- [ ] Documentation updated
- [ ] Shared secret securely stored
- [ ] WPortal team coordinated
- [ ] Staging deployment validated
- [ ] Production deployment plan confirmed
- [ ] Monitoring configured
- [ ] Rollback plan tested
- [ ] Team trained on SSO flow
- [ ] Ready for production release
