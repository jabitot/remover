/**
 * Options page logic
 * Handles settings persistence and statistics display
 */

// Load settings on page load
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await loadStatistics();
  setupEventListeners();
});

/**
 * Load settings from chrome.storage
 */
async function loadSettings() {
  try {
    const settings = await chrome.storage.sync.get([
      'locale',
      'theme',
      'enableContextMenu',
      'enableContentScript'
    ]);

    // Populate form fields
    document.getElementById('locale').value = settings.locale || 'en';
    document.getElementById('theme').value = settings.theme || 'light';
    // Default to false (unchecked) for new features
    document.getElementById('enableContextMenu').checked = settings.enableContextMenu === true;
    document.getElementById('enableContentScript').checked = settings.enableContentScript === true;

  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

/**
 * Load statistics from chrome.storage
 */
async function loadStatistics() {
  try {
    const stats = await chrome.storage.local.get([
      'total_detections',
      'total_cleanings',
      'total_characters'
    ]);

    document.getElementById('totalDetections').textContent =
      formatNumber(stats.total_detections || 0);
    document.getElementById('totalCleanings').textContent =
      formatNumber(stats.total_cleanings || 0);
    document.getElementById('totalCharacters').textContent =
      formatNumber(stats.total_characters || 0);

  } catch (error) {
    console.error('Error loading statistics:', error);
  }
}

/**
 * Format number with commas
 */
function formatNumber(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  // Save on change
  document.getElementById('locale').addEventListener('change', saveSettings);
  document.getElementById('theme').addEventListener('change', saveSettings);
  document.getElementById('enableContextMenu').addEventListener('change', saveSettings);
  document.getElementById('enableContentScript').addEventListener('change', saveSettings);

  // Reset statistics
  document.getElementById('resetStats').addEventListener('click', resetStatistics);
}

/**
 * Save settings to chrome.storage
 */
async function saveSettings() {
  try {
    const settings = {
      locale: document.getElementById('locale').value,
      theme: document.getElementById('theme').value,
      enableContextMenu: document.getElementById('enableContextMenu').checked,
      enableContentScript: document.getElementById('enableContentScript').checked
    };

    await chrome.storage.sync.set(settings);

    // Show save indicator
    showSaveIndicator();

  } catch (error) {
    console.error('Error saving settings:', error);
  }
}

/**
 * Show save indicator
 */
function showSaveIndicator() {
  const indicator = document.getElementById('saveIndicator');
  indicator.classList.add('visible');

  setTimeout(() => {
    indicator.classList.remove('visible');
  }, 2000);
}

/**
 * Reset statistics
 */
async function resetStatistics() {
  const confirmed = confirm('Are you sure you want to reset all statistics? This cannot be undone.');

  if (confirmed) {
    try {
      await chrome.storage.local.set({
        total_detections: 0,
        total_cleanings: 0,
        total_characters: 0
      });

      // Reload statistics
      await loadStatistics();

      // Show save indicator
      showSaveIndicator();

    } catch (error) {
      console.error('Error resetting statistics:', error);
    }
  }
}
