/**
 * Supabase API Client for Chrome Extension
 * Handles all communication with Supabase backend
 */

import { ENDPOINTS, getAuthHeaders } from './endpoints.js';

export class SupabaseClient {
  constructor() {
    this.baseUrl = ENDPOINTS.SUPABASE_URL;
    this.anonKey = ENDPOINTS.SUPABASE_ANON_KEY;
  }

  /**
   * Verify user token and get premium status
   * @param {string} accessToken - User's JWT access token
   * @param {boolean} validateOnly - If true, only validate token without fetching full status
   * @returns {Promise<Object>} Verification result
   */
  async verifyToken(accessToken, validateOnly = false) {
    try {
      const response = await fetch(ENDPOINTS.EXTENSION_VERIFY, {
        method: 'POST',
        headers: getAuthHeaders(accessToken),
        body: JSON.stringify({ validate_only: validateOnly }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Token verification failed');
      }

      return await response.json();
    } catch (error) {
      console.error('Token verification error:', error);
      throw error;
    }
  }

  /**
   * Refresh access token using refresh token
   * @param {string} refreshToken - User's refresh token
   * @returns {Promise<Object>} New tokens
   */
  async refreshToken(refreshToken) {
    try {
      const response = await fetch(`${this.baseUrl}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': this.anonKey,
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error_description || 'Token refresh failed');
      }

      const data = await response.json();
      return {
        access_token: data.access_token,
        refresh_token: data.refresh_token,
        expires_at: data.expires_at,
        expires_in: data.expires_in,
      };
    } catch (error) {
      console.error('Token refresh error:', error);
      throw error;
    }
  }

  /**
   * Get user information using access token
   * @param {string} accessToken - User's JWT access token
   * @returns {Promise<Object>} User data
   */
  async getUser(accessToken) {
    try {
      const response = await fetch(`${this.baseUrl}/auth/v1/user`, {
        method: 'GET',
        headers: getAuthHeaders(accessToken),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to get user');
      }

      return await response.json();
    } catch (error) {
      console.error('Get user error:', error);
      throw error;
    }
  }

  /**
   * Sign out user (invalidate refresh token)
   * @param {string} accessToken - User's JWT access token
   * @returns {Promise<void>}
   */
  async signOut(accessToken) {
    try {
      const response = await fetch(`${this.baseUrl}/auth/v1/logout`, {
        method: 'POST',
        headers: getAuthHeaders(accessToken),
      });

      if (!response.ok) {
        // Don't throw error on sign out failure, just log it
        console.warn('Sign out request failed, clearing local data anyway');
      }
    } catch (error) {
      console.error('Sign out error:', error);
      // Don't throw - we'll clear local data regardless
    }
  }
}
