/**
 * Security Utilities
 * 
 * - API key masking
 * - Sensitive data redaction
 * - Security headers helper
 */

/**
 * Mask an API key for logging (show first 4 and last 4 chars only)
 */
export const maskApiKey = (key: string | undefined): string => {
  if (!key) return 'not-set';
  if (key.length < 10) return '***';
  return `${key.substring(0, 4)}...${key.substring(key.length - 4)}`;
};

/**
 * Redact sensitive fields from any object
 */
export const redactSensitiveData = <T extends Record<string, unknown>>(
  data: T,
  sensitiveFields: string[] = ['apiKey', 'api_key', 'key', 'token', 'secret', 'password', 'privateKey']
): T => {
  const redacted = { ...data };
  
  for (const key of Object.keys(redacted)) {
    const lowerKey = key.toLowerCase();
    
    if (sensitiveFields.some(field => lowerKey.includes(field.toLowerCase()))) {
      const value = redacted[key];
      if (typeof value === 'string') {
        redacted[key] = maskApiKey(value) as T[Extract<keyof T, string>];
      }
    } else if (typeof redacted[key] === 'object' && redacted[key] !== null) {
      redacted[key] = redactSensitiveData(
        redacted[key] as Record<string, unknown>,
        sensitiveFields
      ) as T[Extract<keyof T, string>];
    }
  }
  
  return redacted;
};

/**
 * Validate that a string doesn't contain common API key patterns
 * Useful for preventing accidental key commits
 */
export const containsApiKey = (text: string): boolean => {
  const apiKeyPatterns = [
    /AIza[0-9A-Za-z_-]{35}/, // Google API keys
    /sk-[a-zA-Z0-9]{48}/,    // OpenAI keys
    /ghp_[a-zA-Z0-9]{36}/,   // GitHub tokens
    /[0-9a-f]{64}/,          // Generic hex keys
  ];
  
  return apiKeyPatterns.some(pattern => pattern.test(text));
};

/**
 * Security headers for additional protection
 */
export const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
