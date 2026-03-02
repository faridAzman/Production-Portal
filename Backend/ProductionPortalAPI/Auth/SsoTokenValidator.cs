using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;

namespace ProductionPortalAPI.Auth
{
    /// <summary>
    /// Interface for validating SSO tokens from WPortal
    /// </summary>
    public interface ISsoTokenValidator
    {
        /// <summary>
        /// Validates an SSO token received from WPortal
        /// </summary>
        /// <param name="token">JWT token from WPortal</param>
        /// <param name="principal">ClaimsPrincipal if valid, null otherwise</param>
        /// <param name="errorMessage">Error message if validation fails</param>
        /// <returns>True if token is valid and verified</returns>
        bool TryValidateSsoToken(string token, out ClaimsPrincipal? principal, out string? errorMessage);

        /// <summary>
        /// Extracts user information from validated SSO token claims
        /// </summary>
        /// <param name="principal">Validated ClaimsPrincipal</param>
        /// <returns>Tuple of (userId, role)</returns>
        (string? userId, string? role) ExtractUserInfo(ClaimsPrincipal principal);

        /// <summary>
        /// Logs authentication attempt details
        /// </summary>
        void LogAuthenticationAttempt(string userId, bool success, string? reason = null);
    }

    /// <summary>
    /// Implements SSO token validation for WPortal integration
    /// </summary>
    public class SsoTokenValidator : ISsoTokenValidator
    {
        private readonly ILogger<SsoTokenValidator> _logger;
        private readonly IConfiguration _configuration;
        private readonly JwtSecurityTokenHandler _tokenHandler = new();

        public SsoTokenValidator(ILogger<SsoTokenValidator> logger, IConfiguration configuration)
        {
            _logger = logger;
            _configuration = configuration;
        }

        public bool TryValidateSsoToken(string token, out ClaimsPrincipal? principal, out string? errorMessage)
        {
            principal = null;
            errorMessage = null;

            try
            {
                _logger.LogInformation($"{SsoConstants.LOG_PREFIX} Validating SSO token from WPortal");

                if (string.IsNullOrWhiteSpace(token))
                {
                    errorMessage = "Token is empty or null";
                    _logger.LogWarning($"{SsoConstants.LOG_PREFIX} {errorMessage}");
                    return false;
                }

                var sharedSecret = _configuration["Sso:WPortalSharedSecret"] ?? SsoConstants.WPORTAL_SHARED_SECRET;
                var wPortalIssuer = _configuration["Sso:WPortalIssuer"] ?? SsoConstants.WPORTAL_ISSUER;

                var validationParameters = new TokenValidationParameters
                {
                    // Verification settings
                    ValidateIssuer = true,
                    ValidateAudience = false, // SSO tokens may not have audience claim
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,

                    // Expected values
                    ValidIssuer = wPortalIssuer,
                    IssuerSigningKey = new SymmetricSecurityKey(
                        Encoding.UTF8.GetBytes(sharedSecret)),

                    // Clock skew tolerance (in case of time drift between servers)
                    ClockSkew = TimeSpan.FromSeconds(5)
                };

                // Validate and return claims principal
                principal = _tokenHandler.ValidateToken(token, validationParameters, out SecurityToken validatedToken);

                var userId = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                _logger.LogInformation($"{SsoConstants.LOG_PREFIX} Token validation successful. UserId: {userId}");

                return true;
            }
            catch (SecurityTokenExpiredException ex)
            {
                errorMessage = "SSO token has expired. Please log in again.";
                _logger.LogWarning($"{SsoConstants.LOG_PREFIX} Token expired: {ex.Message}");
            }
            catch (SecurityTokenInvalidSignatureException ex)
            {
                errorMessage = "SSO token signature is invalid.";
                _logger.LogError($"{SsoConstants.LOG_PREFIX} Invalid token signature: {ex.Message}");
            }
            catch (SecurityTokenInvalidIssuerException ex)
            {
                errorMessage = "SSO token has invalid issuer.";
                _logger.LogError($"{SsoConstants.LOG_PREFIX} Invalid issuer: {ex.Message}");
            }
            catch (SecurityTokenInvalidAlgorithmException ex)
            {
                errorMessage = "SSO token has invalid algorithm.";
                _logger.LogError($"{SsoConstants.LOG_PREFIX} Invalid algorithm: {ex.Message}");
            }
            catch (SecurityTokenDecryptionFailedException ex)
            {
                errorMessage = "SSO token decryption failed.";
                _logger.LogError($"{SsoConstants.LOG_PREFIX} Decryption failed: {ex.Message}");
            }
            catch (ArgumentException ex)
            {
                errorMessage = "Invalid token format.";
                _logger.LogError($"{SsoConstants.LOG_PREFIX} Invalid format: {ex.Message}");
            }
            catch (Exception ex)
            {
                errorMessage = "Failed to validate SSO token.";
                _logger.LogError($"{SsoConstants.LOG_PREFIX} Validation failed: {ex.GetType().Name} - {ex.Message}");
            }

            return false;
        }

        public (string? userId, string? role) ExtractUserInfo(ClaimsPrincipal principal)
        {
            var userId = principal.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = principal.FindFirst(ClaimTypes.Role)?.Value ?? "user";

            _logger.LogInformation($"{SsoConstants.LOG_PREFIX} Extracted user info - UserId: {userId}, Role: {role}");

            return (userId, role);
        }

        public void LogAuthenticationAttempt(string userId, bool success, string? reason = null)
        {
            if (success)
            {
                _logger.LogInformation($"{SsoConstants.LOG_PREFIX} Authentication successful - UserId: {userId}");
            }
            else
            {
                _logger.LogWarning($"{SsoConstants.LOG_PREFIX} Authentication failed - UserId: {userId}, Reason: {reason ?? "Unknown"}");
            }
        }
    }
}
