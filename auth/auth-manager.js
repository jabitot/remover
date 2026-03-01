/**
 * Authentication Manager
 * Main authentication controller for Chrome extension
 */

import { TokenManager } from './token-manager.js';
import { OAuthHandler } from './oauth-handler.js';
import { SupabaseClient } from '../api/supabase-client.js';

export class AuthManager {
  constructor() {
    this.tokenManager = new TokenManager();
    this.oauthHandler = new OAuthHandler();
    this.supabaseClient = new SupabaseClient();
    this.authStateListeners = new Set();
    this.VERIFICATION_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
  }

  /**
   * Initialize authentication manager
   * Sets up alarms for token refresh and periodic verification
   */
  async initialize() {
    console.log('Initializing AuthManager...');

    // Check for existing auth
    const authData = await this.tokenManager.getAuthData();

    if (authData) {
      // Verify token is still valid
      const isValid = await this.tokenManager.isTokenValid();

      if (!isValid) {
        // Token expired, try to refresh
        const refreshed = await this.tokenManager.refreshToken();

        if (!refreshed) {
          // Refresh failed, sign out
          await this.signOut();
        }
      } else {
        // Token is valid, check if we need to verify premium status
        await this.checkAndVerifyPremiumStatus();
      }
    }

    // Set up periodic alarms
    this.setupPeriodicAlarms();

    console.log('AuthManager initialized');
  }

  /**
   * Start sign-in flow
   * @returns {Promise<Object>} Auth data
   */
  async signIn() {
    try {
      console.log('Starting sign-in flow...');

      // Start OAuth flow
      const authData = await this.oauthHandler.startAuthFlow();

      // Store auth data
      await this.tokenManager.storeAuthData(authData);

      // Notify listeners
      this.notifyAuthStateChange(true);

      console.log('Sign-in successful');
      return authData;
    } catch (error) {
      console.error('Sign-in failed:', error);
      throw error;
    }
  }

  /**
   * Sign out user
   */
  async signOut() {
    try {
      console.log('Signing out...');

      // Get access token to invalidate on server
      const accessToken = await this.tokenManager.getValidAccessToken();

      if (accessToken) {
        // Sign out on server (invalidate refresh token)
        await this.supabaseClient.signOut(accessToken);
      }

      // Clear local auth data
      await this.tokenManager.clearAuthData();

      // Notify listeners
      this.notifyAuthStateChange(false);

      console.log('Sign-out successful');
    } catch (error) {
      console.error('Sign-out error:', error);
      // Still clear local data even if server sign-out fails
      await this.tokenManager.clearAuthData();
      this.notifyAuthStateChange(false);
    }
  }

  /**
   * Check if user is authenticated
   * @returns {Promise<boolean>} True if authenticated
   */
  async isAuthenticated() {
    return await this.tokenManager.isTokenValid();
  }

  /**
   * Get user information
   * @returns {Promise<Object|null>} User data
   */
  async getUser() {
    return await this.tokenManager.getUser();
  }

  /**
   * Get premium status with 24-hour cache
   * @param {boolean} forceVerify - Force server verification regardless of cache
   * @returns {Promise<Object>} Premium status
   */
  async getPremiumStatus(forceVerify = false) {
    const cachedStatus = await this.tokenManager.getPremiumStatus();

    // Check if we need to verify with server
    const needsVerification = forceVerify || this.shouldVerifyPremiumStatus(cachedStatus.lastVerified);

    if (needsVerification && await this.isAuthenticated()) {
      try {
        await this.verifyPremiumStatus();
        // Get updated status after verification
        return await this.tokenManager.getPremiumStatus();
      } catch (error) {
        console.error('Premium status verification failed, using cached:', error);
        // Return cached status if verification fails (offline grace period)
      }
    }

    return cachedStatus;
  }

  /**
   * Check if premium status should be verified (> 24 hours old)
   * @param {number|null} lastVerified - Timestamp of last verification
   * @returns {boolean} True if verification is needed
   */
  shouldVerifyPremiumStatus(lastVerified) {
    if (!lastVerified) {
      return true;
    }

    const timeSinceVerification = Date.now() - lastVerified;
    return timeSinceVerification >= this.VERIFICATION_INTERVAL;
  }

  /**
   * Verify premium status with server
   */
  async verifyPremiumStatus() {
    try {
      const accessToken = await this.tokenManager.getValidAccessToken();

      if (!accessToken) {
        throw new Error('No valid access token');
      }

      console.log('Verifying premium status with server...');
      const result = await this.supabaseClient.verifyToken(accessToken, false);

      // Update cached premium status
      await this.tokenManager.updatePremiumStatus(
        result.is_premium,
        result.subscription_type
      );

      console.log('Premium status verified:', result.is_premium);
    } catch (error) {
      console.error('Premium status verification failed:', error);
      throw error;
    }
  }

  /**
   * Check and verify premium status if needed
   */
  async checkAndVerifyPremiumStatus() {
    const status = await this.tokenManager.getPremiumStatus();

    if (this.shouldVerifyPremiumStatus(status.lastVerified)) {
      try {
        await this.verifyPremiumStatus();
      } catch (error) {
        console.error('Failed to verify premium status on init:', error);
      }
    }
  }

  /**
   * Set up periodic alarms for token refresh and verification
   */
  setupPeriodicAlarms() {
    // Token refresh alarm (every hour)
    chrome.alarms.create('token-refresh', {
      periodInMinutes: 60,
    });

    // Premium verification alarm (every 24 hours)
    chrome.alarms.create('premium-verification', {
      periodInMinutes: 24 * 60,
    });

    // Listen for alarms
    chrome.alarms.onAlarm.addListener((alarm) => {
      if (alarm.name === 'token-refresh') {
        this.handleTokenRefreshAlarm();
      } else if (alarm.name === 'premium-verification') {
        this.handlePremiumVerificationAlarm();
      }
    });
  }

  /**
   * Handle token refresh alarm
   */
  async handleTokenRefreshAlarm() {
    if (await this.isAuthenticated()) {
      if (await this.tokenManager.needsRefresh()) {
        console.log('Token refresh alarm triggered');
        await this.tokenManager.refreshToken();
      }
    }
  }

  /**
   * Handle premium verification alarm
   */
  async handlePremiumVerificationAlarm() {
    if (await this.isAuthenticated()) {
      console.log('Premium verification alarm triggered');
      await this.checkAndVerifyPremiumStatus();
    }
  }

  /**
   * Add auth state change listener
   * @param {Function} callback - Callback function (receives isAuthenticated boolean)
   */
  addAuthStateListener(callback) {
    this.authStateListeners.add(callback);
  }

  /**
   * Remove auth state change listener
   * @param {Function} callback - Callback function to remove
   */
  removeAuthStateListener(callback) {
    this.authStateListeners.delete(callback);
  }

  /**
   * Notify all auth state listeners
   * @param {boolean} isAuthenticated - Current auth state
   */
  notifyAuthStateChange(isAuthenticated) {
    this.authStateListeners.forEach(callback => {
      try {
        callback(isAuthenticated);
      } catch (error) {
        console.error('Error in auth state listener:', error);
      }
    });
  }
}
