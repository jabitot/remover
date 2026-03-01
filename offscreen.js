/**
 * Offscreen document for clipboard operations
 * This is required in Manifest V3 for service workers to access clipboard
 */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'copy' && message.text) {
    // Copy text to clipboard
    navigator.clipboard.writeText(message.text)
      .then(() => {
        console.log('Text copied to clipboard successfully');
        sendResponse({ success: true });
      })
      .catch((error) => {
        console.error('Failed to copy text:', error);
        sendResponse({ success: false, error: error.message });
      });

    return true; // Will respond asynchronously
  }
});
