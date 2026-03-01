/**
 * Authentication Utilities
 * Helper functions for authentication-related tasks
 */

/**
 * Format user email for display (truncate if too long)
 * @param {string} email - User email
 * @param {number} maxLength - Maximum length
 * @returns {string} Formatted email
 */
export function formatEmail(email, maxLength = 30) {
  if (!email) return '';
  if (email.length <= maxLength) return email;

  const [localPart, domain] = email.split('@');
  if (!domain) return email.substring(0, maxLength) + '...';

  const maxLocalLength = maxLength - domain.length - 4; // Account for @ and ...
  if (maxLocalLength > 0) {
    return `${localPart.substring(0, maxLocalLength)}...@${domain}`;
  }

  return email.substring(0, maxLength) + '...';
}

/**
 * Get subscription type display name
 * @param {string|null} subscriptionType - Subscription type
 * @returns {string} Display name
 */
export function getSubscriptionDisplayName(subscriptionType) {
  switch (subscriptionType) {
    case 'subscription':
      return 'Premium Subscription';
    case 'lifetime':
      return 'Lifetime Premium';
    default:
      return 'Free';
  }
}

/**
 * Check if premium status is stale (needs verification)
 * @param {number|null} lastVerified - Last verification timestamp
 * @param {number} maxAge - Maximum age in milliseconds (default 24 hours)
 * @returns {boolean} True if stale
 */
export function isPremiumStatusStale(lastVerified, maxAge = 24 * 60 * 60 * 1000) {
  if (!lastVerified) return true;
  return (Date.now() - lastVerified) >= maxAge;
}

/**
 * Format time since last verification
 * @param {number|null} timestamp - Verification timestamp
 * @returns {string} Formatted time
 */
export function formatTimeSince(timestamp) {
  if (!timestamp) return 'Never';

  const now = Date.now();
  const diff = now - timestamp;

  const minutes = Math.floor(diff / (60 * 1000));
  const hours = Math.floor(diff / (60 * 60 * 1000));
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

/**
 * Get character limit for user
 * @param {boolean} isPremium - Whether user is premium
 * @returns {number} Character limit (0 = unlimited)
 */
export function getCharacterLimit(isPremium) {
  return isPremium ? 0 : 500; // 0 means unlimited
}

/**
 * Get cooldown period for user
 * @param {boolean} isPremium - Whether user is premium
 * @returns {number} Cooldown in milliseconds
 */
export function getCooldownPeriod(isPremium) {
  return isPremium ? 0 : 30000; // 0 means no cooldown, otherwise 30 seconds
}

/**
 * Format character count with limit
 * @param {number} count - Current character count
 * @param {number} limit - Character limit (0 = unlimited)
 * @returns {string} Formatted string
 */
export function formatCharacterCount(count, limit) {
  if (limit === 0) {
    return `${count} characters (unlimited)`;
  }
  return `${count} / ${limit} characters`;
}

/**
 * Check if character limit exceeded
 * @param {number} count - Current character count
 * @param {number} limit - Character limit (0 = unlimited)
 * @returns {boolean} True if exceeded
 */
export function isCharacterLimitExceeded(count, limit) {
  if (limit === 0) return false; // Unlimited
  return count > limit;
}

/**
 * Format cooldown time remaining
 * @param {number} milliseconds - Milliseconds remaining
 * @returns {string} Formatted time
 */
export function formatCooldownTime(milliseconds) {
  const seconds = Math.ceil(milliseconds / 1000);
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}m ${remainingSeconds}s`;
}

/**
 * Create error message for auth errors
 * @param {Error} error - Error object
 * @returns {string} User-friendly error message
 */
export function getAuthErrorMessage(error) {
  const message = error.message || '';

  if (message.includes('network') || message.includes('fetch')) {
    return 'Network error. Please check your connection and try again.';
  }

  if (message.includes('token') || message.includes('unauthorized')) {
    return 'Session expired. Please sign in again.';
  }

  if (message.includes('timeout')) {
    return 'Request timed out. Please try again.';
  }

  if (message.includes('cancelled')) {
    return 'Authentication was cancelled.';
  }

  return 'An error occurred. Please try again.';
}

/**
 * Validate auth data structure
 * @param {Object} authData - Auth data to validate
 * @returns {boolean} True if valid
 */
export function isValidAuthData(authData) {
  if (!authData || typeof authData !== 'object') return false;

  const required = ['access_token', 'refresh_token', 'expires_at', 'user'];
  return required.every(field => field in authData);
}

/**
 * Send message to extension runtime
 * @param {string} type - Message type
 * @param {Object} data - Message data
 * @returns {Promise<any>} Response
 */
export async function sendExtensionMessage(type, data = {}) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type, data }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response);
      }
    });
  });
}

/**
 * Open web app in new tab
 * @param {string} path - Path to open (e.g., '/pricing')
 */
export function openWebApp(path = '') {
  // Get web app URL from endpoints
  // This will need to be updated with actual URL
  const webAppUrl = 'https://yourapp.com'; // TODO: Import from endpoints
  chrome.tabs.create({ url: `${webAppUrl}${path}` });
}
