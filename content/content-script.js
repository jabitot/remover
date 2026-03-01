/**
 * Content Script for Chrome Extension
 * Injected into web pages to provide inline cleaning functionality
 */

// Watermark regex for quick cleaning
const WATERMARK_REGEX = /[\u200B-\u200D\uFEFF\u00AD\u2060\u0000-\u001F\u007F]/g;

// State
let cleanButton = null;
let activeElement = null;
let settings = {};
let isInitialized = false;

// ALWAYS listen for auth messages from web app (required for sign-in flow)
// This must happen regardless of enableContentScript setting
window.addEventListener('message', handleWebAppMessage);

// Load settings
chrome.storage.sync.get(['enableContentScript'], (data) => {
  settings = data;
  // Only initialize if explicitly enabled (default is false)
  if (settings.enableContentScript === true) {
    initialize();
  }
});

// Listen for settings changes
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'sync' && changes.enableContentScript) {
    settings.enableContentScript = changes.enableContentScript.newValue;

    if (changes.enableContentScript.newValue === true) {
      // Enable content script features
      initialize();
    } else {
      // Disable content script features
      cleanup();
    }
  }
});

/**
 * Initialize content script
 */
function initialize() {
  // Prevent double initialization
  if (isInitialized) {
    return;
  }

  isInitialized = true;

  // Listen for text selection
  document.addEventListener('mouseup', handleTextSelection);

  // Listen for focus on text fields
  document.addEventListener('focus', handleFocusChange, true);

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener(handleMessage);

  // Note: Auth message listener is set up at top level (always active)

  // Add CSS animations
  injectStyles();
}

/**
 * Handle messages from web app (auth callback page)
 */
function handleWebAppMessage(event) {
  console.log('[ContentScript] Received window message:', {
    source: event.source === window ? 'same-window' : 'different-window',
    origin: event.origin,
    type: event.data?.type
  });

  // Only accept messages from same origin (our web app)
  // This will be checked more strictly in production with actual domain
  if (event.source !== window) {
    console.log('[ContentScript] Ignoring message from different window');
    return;
  }

  // Check if this is an auth success message
  if (event.data && event.data.type === 'EXTENSION_AUTH_SUCCESS') {
    console.log('[ContentScript] Received auth data from web app, forwarding to extension...', {
      userEmail: event.data.data?.user?.email,
      isPremium: event.data.data?.is_premium
    });

    // Forward the auth data to the background script
    chrome.runtime.sendMessage({
      type: 'EXTENSION_AUTH_SUCCESS',
      data: event.data.data
    }).then(response => {
      if (response && response.success) {
        console.log('[ContentScript] Auth data successfully stored in extension');
      } else {
        console.error('[ContentScript] Failed to store auth data:', response);
      }
    }).catch(error => {
      console.error('[ContentScript] Error forwarding auth data:', error);
    });
  }
}

/**
 * Handle text selection
 */
function handleTextSelection(e) {
  const selection = window.getSelection();
  const selectedText = selection.toString();

  if (selectedText.length > 0) {
    showFloatingCleanButton(e.pageX, e.pageY, selectedText);
  } else {
    hideFloatingCleanButton();
  }
}

/**
 * Handle focus change on input fields
 */
function handleFocusChange(e) {
  const element = e.target;

  if (isTextInputField(element)) {
    activeElement = element;
    // Optionally show inline clean button near the field
    // (Commented out to avoid cluttering too many pages)
    // showInlineCleanButton(element);
  }
}

/**
 * Check if element is a text input field
 */
function isTextInputField(element) {
  return (
    element.tagName === 'TEXTAREA' ||
    (element.tagName === 'INPUT' && (element.type === 'text' || element.type === 'email' || element.type === 'search')) ||
    element.contentEditable === 'true' ||
    element.hasAttribute('contenteditable')
  );
}

/**
 * Show floating clean button near selection
 */
function showFloatingCleanButton(x, y, text) {
  hideFloatingCleanButton();

  cleanButton = document.createElement('button');
  cleanButton.textContent = '✨ Clean Text';
  cleanButton.className = 'gpt-watermark-remover-btn';
  cleanButton.style.left = `${x}px`;
  cleanButton.style.top = `${y + 20}px`;

  cleanButton.addEventListener('click', () => {
    handleCleanButtonClick(text);
  });

  document.body.appendChild(cleanButton);

  // Auto-hide after 5 seconds
  setTimeout(() => {
    hideFloatingCleanButton();
  }, 5000);
}

/**
 * Hide floating clean button
 */
function hideFloatingCleanButton() {
  if (cleanButton) {
    cleanButton.remove();
    cleanButton = null;
  }
}

/**
 * Handle clean button click
 */
function handleCleanButtonClick(text) {
  // Remove watermarks
  const cleaned = text.replace(WATERMARK_REGEX, '');

  // Copy to clipboard
  navigator.clipboard.writeText(cleaned).then(() => {
    showTooltip('✓ Cleaned text copied to clipboard!');
  }).catch(() => {
    showTooltip('✗ Failed to copy to clipboard');
  });

  hideFloatingCleanButton();
}

/**
 * Show tooltip notification
 */
function showTooltip(message) {
  const tooltip = document.createElement('div');
  tooltip.textContent = message;
  tooltip.className = 'gpt-watermark-remover-tooltip';
  document.body.appendChild(tooltip);

  // Fade in
  setTimeout(() => {
    tooltip.classList.add('visible');
  }, 10);

  // Fade out and remove
  setTimeout(() => {
    tooltip.classList.remove('visible');
    setTimeout(() => tooltip.remove(), 300);
  }, 2500);
}

/**
 * Handle messages from background script
 */
function handleMessage(message, sender, sendResponse) {
  if (message.action === 'copyCleanedText') {
    // Copy cleaned text to clipboard
    navigator.clipboard.writeText(message.text).then(() => {
      // Show success notification
      showNotification('✓ Cleaned text copied to clipboard!');
      sendResponse({ success: true });
    }).catch((error) => {
      console.error('Failed to copy to clipboard:', error);
      showNotification('✗ Failed to copy to clipboard', true);
      sendResponse({ success: false, error: error.message });
    });
    return true; // Will respond asynchronously
  }

  if (message.action === 'replaceSelection') {
    // Replace selected text with cleaned text
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      range.insertNode(document.createTextNode(message.text));
    }
    sendResponse({ success: true });
  }

  return true;
}

/**
 * Show notification toast
 */
function showNotification(message, isError = false) {
  const notification = document.createElement('div');
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 999999;
    padding: 12px 20px;
    background: ${isError ? '#ef4444' : '#10b981'};
    color: white;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
    animation: gpt-slideIn 0.3s ease-out;
    font-family: system-ui, -apple-system, sans-serif;
  `;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.style.animation = 'gpt-slideOut 0.3s ease-out';
    setTimeout(() => notification.remove(), 300);
  }, 2000);
}

/**
 * Inject CSS styles
 */
function injectStyles() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes gpt-slideIn {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    @keyframes gpt-slideOut {
      from {
        opacity: 1;
        transform: translateY(0);
      }
      to {
        opacity: 0;
        transform: translateY(10px);
      }
    }
  `;
  document.head.appendChild(style);
}

/**
 * Cleanup function to disable content script features
 */
function cleanup() {
  if (!isInitialized) {
    return;
  }

  // Remove event listeners
  document.removeEventListener('mouseup', handleTextSelection);
  document.removeEventListener('focus', handleFocusChange, true);

  // Hide and remove any active clean buttons
  hideFloatingCleanButton();

  // Remove the clean button element if it exists
  if (cleanButton && cleanButton.parentNode) {
    cleanButton.parentNode.removeChild(cleanButton);
    cleanButton = null;
  }

  activeElement = null;
  isInitialized = false;
}

// Clean up on page unload
window.addEventListener('beforeunload', () => {
  hideFloatingCleanButton();
});
