import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SsoHandler } from '../services/ssoHandler';
import { authApi } from '../services/api';

interface SsoLoginProps {
  onLogin: (token: string, userID: string, role: string) => void;
}

/**
 * SSO Login Component
 * Handles authentication flow when user arrives from WPortal with SSO token
 * 
 * Flow:
 * 1. User receives redirect from WPortal with ?sso_token=...
 * 2. This component extracts the token
 * 3. Calls /api/auth/sso-authenticate endpoint
 * 4. Backend validates token and returns new session token
 * 5. Logs user in and redirects to dashboard
 */
export function SsoLogin({ onLogin }: SsoLoginProps) {
  const navigate = useNavigate();
  const [error, setError] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(true);
  const [debugInfo, setDebugInfo] = useState<string>('');

  useEffect(() => {
    const processSso = async () => {
      console.log('[SsoLogin] Component mounted, initializing SSO flow');

      // Debug: Log current URL parameters
      const debug = SsoHandler.debugLogCurrentParams();
      setDebugInfo(JSON.stringify(debug, null, 2));

      const ssoToken = SsoHandler.extractSsoToken();
      if (!ssoToken) {
        console.log('[SsoLogin] No SSO token found in URL');
        setError('Invalid SSO request - no token provided');
        setIsProcessing(false);
        return;
      }

      console.log('[SsoLogin] SSO token extracted, attempting authentication');

      try {
        // Process the SSO token by calling the backend endpoint
        const result = await SsoHandler.processSsoToken(
          ssoToken,
          (token: string) => authApi.ssoAuthenticate(token)
        );

        if (result.success && result.token && result.userId) {
          console.log('[SsoLogin] SSO authentication successful');

          // Clear SSO params from URL to prevent token exposure in browser history
          SsoHandler.cleanSsoParamsFromUrl();

          // Trigger login with the new tokens
          onLogin(result.token, result.userId, result.role || 'user');

          // Get redirect destination (defaults to /dashboard)
          const redirectUrl = SsoHandler.extractRedirectUrl();
          console.log('[SsoLogin] Redirecting to:', redirectUrl);

          // Small delay to ensure state updates complete
          setTimeout(() => {
            navigate(redirectUrl);
          }, 100);
        } else {
          console.error('[SsoLogin] SSO authentication failed:', result.error);
          setError(result.error || 'SSO authentication failed. Please log in manually.');
          setIsProcessing(false);
        }
      } catch (err) {
        console.error('[SsoLogin] Unexpected error during SSO processing:', err);
        setError('An unexpected error occurred during authentication. Please try again.');
        setIsProcessing(false);
      }
    };

    processSso();
  }, [onLogin, navigate]);

  if (isProcessing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#F9FAFB] via-[#EEF2FF] to-[#F9FAFB] flex items-center justify-center py-12 px-4">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8 text-center">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto mb-6"></div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Processing Single Sign-On
            </h2>
            <p className="text-gray-600 mb-4">
              Authenticating you with Production Portal...
            </p>
            <p className="text-xs text-gray-400">
              This should only take a moment. If this takes longer than 5 seconds,
              please <a href="/login" className="text-indigo-600 hover:underline">click here</a>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F9FAFB] via-[#EEF2FF] to-[#F9FAFB] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          {/* Error Icon */}
          <div className="rounded-full bg-red-100 p-3 mb-4 mx-auto flex justify-center">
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

          {/* Error Message */}
          <h2 className="text-xl font-semibold text-gray-900 mb-2 text-center">
            Authentication Failed
          </h2>
          <p className="text-red-600 mb-6 text-center text-sm">
            {error}
          </p>

          {/* Debug Information */}
          {debugInfo && (
            <details className="mb-6 text-xs">
              <summary className="cursor-pointer text-gray-500 hover:text-gray-700 font-medium">
                Debug Information
              </summary>
              <pre className="mt-2 p-2 bg-gray-100 rounded text-left overflow-auto text-xs">
                {debugInfo}
              </pre>
            </details>
          )}

          {/* Actions */}
          <div className="space-y-3">
            <button
              onClick={() => navigate('/login')}
              className="w-full bg-indigo-600 text-white py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
            >
              Go to Login
            </button>
            <button
              onClick={() => navigate('/')}
              className="w-full bg-gray-200 text-gray-800 py-2 rounded-lg font-medium hover:bg-gray-300 transition-colors"
            >
              Go to Home
            </button>
          </div>

          {/* Troubleshooting Tips */}
          <div className="mt-6 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
            <p className="text-xs font-semibold text-yellow-800 mb-2">Troubleshooting Tips:</p>
            <ul className="text-xs text-yellow-700 space-y-1">
              <li>• Check that you were redirected from WPortal</li>
              <li>• Verify your browser has cookies enabled</li>
              <li>• Try clearing browser cache and try again</li>
              <li>• Open browser console (F12) for detailed error logs</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
