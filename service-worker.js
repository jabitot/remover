/**
 * Background Service Worker for Chrome Extension
 * Handles context menus, background tasks, and authentication
 */

import { AuthManager } from '../auth/auth-manager.js';

// Watermark regex for use in background (same as in watermark-core.js)
const WATERMARK_REGEX = /[\u200B-\u200D\uFEFF\u00AD\u2060\u0000-\u001F\u007F]/g;

// Initialize Auth Manager
const authManager = new AuthManager();

// Install handler - runs when extension is installed
chrome.runtime.onInstalled.addListener(async () => {
  console.log('GPT Watermark Remover installed');

  // Initialize Auth Manager
  await authManager.initialize();

  // Initialize default settings
  chrome.storage.sync.get(['locale', 'theme', 'enableContextMenu', 'enableContentScript'], (data) => {
    if (!data.locale) {
      chrome.storage.sync.set({ locale: 'en' });
    }
    if (!data.theme) {
      chrome.storage.sync.set({ theme: 'light' });
    }
    // Default to false (disabled) for context menu and content script
    if (data.enableContextMenu === undefined) {
      chrome.storage.sync.set({ enableContextMenu: false });
    }
    if (data.enableContentScript === undefined) {
      chrome.storage.sync.set({ enableContentScript: false });
    }

    // Only create context menu if enabled
    if (data.enableContextMenu === true) {
      createContextMenu();
    }
  });
});

// Initialize auth manager on startup
authManager.initialize();

/**
 * Create context menu for selected text
 */
function createContextMenu() {
  // Remove existing menu if any
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'remove-watermarks',
      title: 'Remove AI Watermarks',
      contexts: ['selection']
    });
  });
}

/**
 * Context menu click handler
 */
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'remove-watermarks' && info.selectionText) {
    // Remove watermarks from selected text
    const cleaned = info.selectionText.replace(WATERMARK_REGEX, '');

    // Copy directly to clipboard using offscreen document (MV3 best practice)
    try {
      await copyToClipboard(cleaned);

      // Show success badge
      chrome.action.setBadgeText({ text: '✓', tabId: tab.id });
      chrome.action.setBadgeBackgroundColor({ color: '#10b981', tabId: tab.id });
      setTimeout(() => {
        chrome.action.setBadgeText({ text: '', tabId: tab.id });
      }, 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      // Show error badge
      chrome.action.setBadgeText({ text: '✗', tabId: tab.id });
      chrome.action.setBadgeBackgroundColor({ color: '#ef4444', tabId: tab.id });
      setTimeout(() => {
        chrome.action.setBadgeText({ text: '', tabId: tab.id });
      }, 2000);
    }
  }
});

/**
 * Copy text to clipboard using offscreen document
 * This is the recommended MV3 approach for clipboard access from service worker
 */
async function copyToClipboard(text) {
  // Service workers can't access clipboard directly, so we use offscreen document
  const data = { type: 'copy', text };

  try {
    // Check if offscreen document already exists
    const existingContexts = await chrome.runtime.getContexts({
      contextTypes: ['OFFSCREEN_DOCUMENT'],
      documentUrls: [chrome.runtime.getURL('offscreen.html')]
    });

    if (existingContexts.length === 0) {
      // Create offscreen document
      await chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['CLIPBOARD'],
        justification: 'Copy cleaned text to clipboard'
      });
    }

    // Send message to offscreen document
    await chrome.runtime.sendMessage(data);
  } catch (error) {
    console.error('Clipboard copy failed:', error);
    throw error;
  }
}

/**
 * Listen for messages from popup or content scripts
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Handle auth-related messages
  if (message.type === 'EXTENSION_AUTH_SUCCESS') {
    // Received auth data from web app callback
    console.log('[ServiceWorker] Received EXTENSION_AUTH_SUCCESS from content script', {
      userEmail: message.data?.user?.email,
      isPremium: message.data?.is_premium,
      hasAccessToken: !!message.data?.access_token,
      hasRefreshToken: !!message.data?.refresh_token
    });

    // Store auth data first
    authManager.tokenManager.storeAuthData(message.data).then(async () => {
      console.log('[ServiceWorker] Auth data successfully stored');
      authManager.notifyAuthStateChange(true);

      // Immediately verify premium status with server to ensure accuracy
      // This fixes race conditions where webapp callback may send incomplete data
      console.log('[ServiceWorker] Verifying premium status with server...');
      try {
        await authManager.verifyPremiumStatus();
        console.log('[ServiceWorker] Premium status verified successfully');
      } catch (error) {
        console.error('[ServiceWorker] Premium status verification failed, using callback data:', error);
        // Non-fatal - we already have data from callback
      }

      sendResponse({ success: true });
    }).catch((error) => {
      console.error('[ServiceWorker] Failed to store auth data:', error);
      sendResponse({ success: false, error: error.message });
    });
    return true; // Keep channel open for async response
  }

  if (message.action === 'signIn') {
    authManager.signIn().then((authData) => {
      sendResponse({ success: true, data: authData });
    }).catch((error) => {
      sendResponse({ success: false, error: error.message });
    });
    return true;
  }

  if (message.action === 'signOut') {
    authManager.signOut().then(() => {
      sendResponse({ success: true });
    }).catch((error) => {
      sendResponse({ success: false, error: error.message });
    });
    return true;
  }

  if (message.action === 'getAuthStatus') {
    Promise.all([
      authManager.isAuthenticated(),
      authManager.getUser(),
      authManager.getPremiumStatus()
    ]).then(([isAuthenticated, user, premiumStatus]) => {
      sendResponse({
        success: true,
        isAuthenticated,
        user,
        premiumStatus
      });
    }).catch((error) => {
      sendResponse({ success: false, error: error.message });
    });
    return true;
  }

  if (message.action === 'verifyPremiumStatus') {
    authManager.verifyPremiumStatus().then(() => {
      return authManager.getPremiumStatus();
    }).then((premiumStatus) => {
      sendResponse({ success: true, premiumStatus });
    }).catch((error) => {
      sendResponse({ success: false, error: error.message });
    });
    return true;
  }

  if (message.action === 'getSettings') {
    chrome.storage.sync.get(null, (settings) => {
      sendResponse(settings);
    });
    return true; // Keep channel open for async response
  }

  if (message.action === 'cleanLargeDocument') {
    // Handle large document processing in background
    // (Future enhancement - for now popup handles it)
    sendResponse({ success: true });
  }
});

/**
 * Listen for settings changes to update context menu
 */
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'sync' && changes.enableContextMenu) {
    if (changes.enableContextMenu.newValue === false) {
      chrome.contextMenus.removeAll();
    } else {
      createContextMenu();
    }
  }
});

/**
 * Handle alarm for periodic tasks
 * Auth Manager sets up its own alarms for token refresh and premium verification
 */
chrome.alarms.create('periodicCheck', { periodInMinutes: 60 });

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'periodicCheck') {
    // Could be used for checking cooldown status or cleaning up storage
    console.log('Periodic check running');
  }
  // Note: Auth-related alarms (token-refresh, premium-verification) are handled by AuthManager
});
