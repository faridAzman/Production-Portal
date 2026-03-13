/**
 * Single Sign-On (SSO) Handler for Production Portal
 * Handles receiving and validating SSO tokens from WPortal
 */

/**
 * SSO Handler for receiving and validating SSO tokens from WPortal
 */
export class SsoHandler {
  private static readonly SSO_TOKEN_PARAM = 'sso_token';
  private static readonly SSO_REDIRECT_PARAM = 'redirect_to';
  private static readonly SSO_USER_PARAM = 'user_id';

  /**
   * Check if current URL contains SSO token parameter
   */
  static hasSsoToken(): boolean {
    const params = new URLSearchParams(window.location.search);
    const hasSso = params.has(this.SSO_TOKEN_PARAM);
    console.log('[SSO] Checking for SSO token in URL:', hasSso);
    return hasSso;
  }

  /**
   * Extract SSO token from URL query parameters
   */
  static extractSsoToken(): string | null {
    const params = new URLSearchParams(window.location.search);
    const token = params.get(this.SSO_TOKEN_PARAM);
    if (token) {
      console.log('[SSO] SSO token found in URL, length:', token.length);
    } else {
      console.log('[SSO] No SSO token in URL');
    }
    return token;
  }

  /**
   * Extract redirect destination from URL parameters
   */
  static extractRedirectUrl(): string {
    const params = new URLSearchParams(window.location.search);
    const redirectUrl = params.get(this.SSO_REDIRECT_PARAM) || '/dashboard';
    console.log('[SSO] Redirect URL:', redirectUrl);
    return redirectUrl;
  }

  /**
   * Process SSO token and authenticate user
   * Makes API call to /api/auth/sso-authenticate with the token
   * 
   * @param ssoToken - JWT token from WPortal
   * @param apiCall - Function to call API (allows dependency injection for testing)
   * @returns Promise with authentication result
   */
  static async processSsoToken(
    ssoToken: string,
    apiCall: (token: string) => Promise<{ token: string; userID: string; role: string; email: string }>
  ): Promise<{
    success: boolean;
    token?: string;
    userId?: string;
    role?: string;
    email?: string;
    error?: string;
  }> {
    console.log('[SSO] Processing SSO token from WPortal');

    try {
      // Call the API endpoint to validate and process SSO token
      const response = await apiCall(ssoToken);

      console.log('[SSO] API response received');
      console.log('[SSO] Authentication successful', {
        userId: response.userID,
        role: response.role,
        tokenLength: response.token.length
      });

      return {
        success: true,
        token: response.token,
        userId: response.userID,
        role: response.role,
        email: response.email
      };
    } catch (error: unknown) {
      const errorMessage = extractErrorMessage(error);
      console.error('[SSO] API call failed:', errorMessage);

      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Generate SSO redirect URL for embedding in WPortal
   * Creates a URL to redirect users from WPortal to Production Portal with SSO token
   * 
   * @param productionPortalUrl - Base URL of Production Portal
   * @param ssoToken - Token to pass
   * @param redirectTo - Where to redirect after auth (default: /dashboard)
   * @returns Complete redirect URL with token and parameters
   */
  static generateSsoRedirectUrl(
    productionPortalUrl: string,
    ssoToken: string,
    redirectTo: string = '/dashboard'
  ): string {
    try {
      const url = new URL(productionPortalUrl);
      url.pathname = url.pathname.replace(/\/$/, '') + '/sso-login';
      url.searchParams.append(this.SSO_TOKEN_PARAM, ssoToken);
      url.searchParams.append(this.SSO_REDIRECT_PARAM, redirectTo);
      const finalUrl = url.toString();
      console.log('[SSO] Generated redirect URL');
      return finalUrl;
    } catch (error) {
      console.error('[SSO] Failed to generate redirect URL:', error);
      throw error;
    }
  }

  /**
   * Clean SSO parameters from URL history
   * Removes SSO-specific query parameters after successful authentication
   * This prevents accidental token exposure in browser history
   */
  static cleanSsoParamsFromUrl(): void {
    const url = new URL(window.location.href);
    url.searchParams.delete(this.SSO_TOKEN_PARAM);
    url.searchParams.delete(this.SSO_REDIRECT_PARAM);
    url.searchParams.delete(this.SSO_USER_PARAM);
    window.history.replaceState({}, document.title, url.toString());
    console.log('[SSO] SSO parameters cleaned from URL');
  }

  /**
   * Debug helper - logs current SSO parameters
   * Useful for troubleshooting SSO flow
   */
  static debugLogCurrentParams(): { hasSsoToken: boolean; tokenLength: number; redirectTo: string; userId: string; fullUrl: string } {
    const params = new URLSearchParams(window.location.search);
    const debugInfo = {
      hasSsoToken: params.has(this.SSO_TOKEN_PARAM),
      tokenLength: params.get(this.SSO_TOKEN_PARAM)?.length || 0,
      redirectTo: params.get(this.SSO_REDIRECT_PARAM) || 'not set',
      userId: params.get(this.SSO_USER_PARAM) || 'not set',
      fullUrl: window.location.href
    };
    console.log('[SSO] Current Parameters:', debugInfo);
    return debugInfo;
  }
}

/**
 * Helper function to extract error message from various error types
 */
function extractErrorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    // Axios error response
    if ('response' in error) {
      const response = (error as { response?: { data?: unknown } }).response?.data;
      if (typeof response === 'string') return response;
      if (response && typeof response === 'object' && 'message' in response) {
        return (response as { message: string }).message;
      }
    }
    // Standard error object
    if ('message' in error) {
      return (error as { message: string }).message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'SSO authentication failed - Unknown error';
}
