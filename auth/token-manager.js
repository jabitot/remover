/**
 * Token Manager
 * Handles JWT token storage, retrieval, and validation
 */

import { SupabaseClient } from '../api/supabase-client.js';

export class TokenManager {
  constructor() {
    this.supabaseClient = new SupabaseClient();
    this.STORAGE_KEY = 'gpt_watermark_remover_auth';
    this.REFRESH_THRESHOLD = 5 * 60 * 1000; // Refresh if expires in < 5 minutes
  }

  /**
   * Store authentication data in chrome.storage.local
   * @param {Object} authData - Authentication data including tokens and user info
   */
  async storeAuthData(authData) {
    try {
      const dataToStore = {
        access_token: authData.access_token,
        refresh_token: authData.refresh_token,
        expires_at: authData.expires_at,
        user: authData.user,
        is_premium: authData.is_premium,
        subscription_type: authData.subscription_type,
        verified_at: authData.verified_at || Date.now(),
      };

      await chrome.storage.local.set({ [this.STORAGE_KEY]: dataToStore });
      console.log('Auth data stored successfully');
    } catch (error) {
      console.error('Error storing auth data:', error);
      throw error;
    }
  }

  /**
   * Get authentication data from chrome.storage.local
   * @returns {Promise<Object|null>} Authentication data or null if not found
   */
  async getAuthData() {
    try {
      const result = await chrome.storage.local.get(this.STORAGE_KEY);
      return result[this.STORAGE_KEY] || null;
    } catch (error) {
      console.error('Error getting auth data:', error);
      return null;
    }
  }

  /**
   * Clear all authentication data
   */
  async clearAuthData() {
    try {
      await chrome.storage.local.remove(this.STORAGE_KEY);
      console.log('Auth data cleared successfully');
    } catch (error) {
      console.error('Error clearing auth data:', error);
      throw error;
    }
  }

  /**
   * Check if access token exists and is valid
   * @returns {Promise<boolean>} True if token is valid
   */
  async isTokenValid() {
    const authData = await this.getAuthData();

    if (!authData || !authData.access_token) {
      return false;
    }

    // Check if token is expired
    const expiresAt = authData.expires_at * 1000; // Convert to milliseconds
    const now = Date.now();

    if (now >= expiresAt) {
      console.log('Token has expired');
      return false;
    }

    return true;
  }

  /**
   * Check if token needs refresh (expires soon)
   * @returns {Promise<boolean>} True if token should be refreshed
   */
  async needsRefresh() {
    const authData = await this.getAuthData();

    if (!authData || !authData.expires_at) {
      return false;
    }

    const expiresAt = authData.expires_at * 1000; // Convert to milliseconds
    const now = Date.now();

    // Refresh if expiring in less than REFRESH_THRESHOLD
    return (expiresAt - now) < this.REFRESH_THRESHOLD;
  }

  /**
   * Refresh the access token using refresh token
   * @returns {Promise<boolean>} True if refresh was successful
   */
  async refreshToken() {
    try {
      const authData = await this.getAuthData();

      if (!authData || !authData.refresh_token) {
        console.error('No refresh token available');
        return false;
      }

      console.log('Refreshing access token...');
      const newTokens = await this.supabaseClient.refreshToken(authData.refresh_token);

      // Update stored auth data with new tokens
      const updatedAuthData = {
        ...authData,
        access_token: newTokens.access_token,
        refresh_token: newTokens.refresh_token,
        expires_at: newTokens.expires_at,
      };

      await this.storeAuthData(updatedAuthData);
      console.log('Token refreshed successfully');

      return true;
    } catch (error) {
      console.error('Token refresh failed:', error);
      return false;
    }
  }

  /**
   * Get valid access token (refreshes if needed)
   * @returns {Promise<string|null>} Access token or null if not available
   */
  async getValidAccessToken() {
    // Check if token needs refresh
    if (await this.needsRefresh()) {
      const refreshed = await this.refreshToken();
      if (!refreshed) {
        return null;
      }
    }

    // Check if token is valid
    if (!(await this.isTokenValid())) {
      return null;
    }

    const authData = await this.getAuthData();
    return authData ? authData.access_token : null;
  }

  /**
   * Get user information from stored auth data
   * @returns {Promise<Object|null>} User data or null
   */
  async getUser() {
    const authData = await this.getAuthData();
    return authData ? authData.user : null;
  }

  /**
   * Get premium status from stored auth data
   * @returns {Promise<Object>} Premium status information
   */
  async getPremiumStatus() {
    const authData = await this.getAuthData();

    if (!authData) {
      return {
        isPremium: false,
        subscriptionType: null,
        lastVerified: null,
      };
    }

    return {
      isPremium: authData.is_premium || false,
      subscriptionType: authData.subscription_type || null,
      lastVerified: authData.verified_at || null,
    };
  }

  /**
   * Update premium status (after verification)
   * @param {boolean} isPremium - Premium status
   * @param {string|null} subscriptionType - Type of subscription
   */
  async updatePremiumStatus(isPremium, subscriptionType) {
    const authData = await this.getAuthData();

    if (!authData) {
      console.error('No auth data to update');
      return;
    }

    const updatedAuthData = {
      ...authData,
      is_premium: isPremium,
      subscription_type: subscriptionType,
      verified_at: Date.now(),
    };

    await this.storeAuthData(updatedAuthData);
  }
}
