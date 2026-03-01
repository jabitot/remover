/**
 * OAuth Handler
 * Manages OAuth authentication flow for Chrome extension
 */

import { ENDPOINTS } from '../api/endpoints.js';

export class OAuthHandler {
  constructor() {
    this.authTabId = null;
    this.authWindowId = null;
    this.messageListener = null;
  }

  /**
   * Start OAuth authentication flow
   * Opens a new tab to the web app's extension auth page
   * @returns {Promise<Object>} Authentication data from callback
   */
  async startAuthFlow() {
    return new Promise((resolve, reject) => {
      try {
        // Create a new tab for authentication
        chrome.tabs.create(
          {
            url: ENDPOINTS.EXTENSION_AUTH,
            active: true,
          },
          (tab) => {
            this.authTabId = tab.id;
            this.authWindowId = tab.windowId;

            // Set up message listener for auth callback
            this.setupMessageListener(resolve, reject);

            // Set up tab removal listener (user closed tab)
            this.setupTabRemovedListener(reject);

            // Set up timeout (5 minutes)
            setTimeout(() => {
              this.cleanup();
              reject(new Error('Authentication timeout'));
            }, 5 * 60 * 1000);
          }
        );
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Set up message listener for auth callback
   * @param {Function} resolve - Promise resolve function
   * @param {Function} reject - Promise reject function
   */
  setupMessageListener(resolve, reject) {
    this.messageListener = (message, sender) => {
      // Check if message is from the auth callback page
      if (message.type === 'EXTENSION_AUTH_SUCCESS') {
        console.log('Authentication successful, received auth data');

        // Close the auth tab
        if (this.authTabId) {
          chrome.tabs.remove(this.authTabId, () => {
            // Ignore errors if tab is already closed
            if (chrome.runtime.lastError) {
              console.log('Auth tab already closed');
            }
          });
        }

        this.cleanup();
        resolve(message.data);
      } else if (message.type === 'EXTENSION_AUTH_ERROR') {
        console.error('Authentication failed:', message.error);

        // Close the auth tab
        if (this.authTabId) {
          chrome.tabs.remove(this.authTabId);
        }

        this.cleanup();
        reject(new Error(message.error || 'Authentication failed'));
      }
    };

    chrome.runtime.onMessage.addListener(this.messageListener);
  }

  /**
   * Set up tab removed listener
   * @param {Function} reject - Promise reject function
   */
  setupTabRemovedListener(reject) {
    this.tabRemovedListener = (tabId) => {
      if (tabId === this.authTabId) {
        console.log('Auth tab was closed by user');
        this.cleanup();
        reject(new Error('Authentication cancelled by user'));
      }
    };

    chrome.tabs.onRemoved.addListener(this.tabRemovedListener);
  }

  /**
   * Clean up listeners
   */
  cleanup() {
    if (this.messageListener) {
      chrome.runtime.onMessage.removeListener(this.messageListener);
      this.messageListener = null;
    }

    if (this.tabRemovedListener) {
      chrome.tabs.onRemoved.removeListener(this.tabRemovedListener);
      this.tabRemovedListener = null;
    }

    this.authTabId = null;
    this.authWindowId = null;
  }
}
