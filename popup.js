/**
 * Popup UI Logic for Chrome Extension
 * Handles all interactions in the popup window
 */

// Global state
let currentLocale = 'en';
let cooldownInterval = null;
let selectedFile = null;
let authState = {
  isAuthenticated: false,
  user: null,
  isPremium: false,
  subscriptionType: null
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await loadAuthStatus();
  await checkCooldown();
  setupEventListeners();
  updateUI();
});

/**
 * Load settings from chrome.storage
 */
async function loadSettings() {
  try {
    const data = await chrome.storage.sync.get(['locale', 'theme']);
    currentLocale = data.locale || 'en';

    // Apply theme
    if (data.theme === 'dark') {
      document.body.classList.add('dark');
    } else if (data.theme === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) document.body.classList.add('dark');
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

/**
 * Load authentication status from background
 */
async function loadAuthStatus() {
  try {
    // Show loading state
    showAuthLoading(true);

    // Get auth status from background service worker
    const response = await chrome.runtime.sendMessage({ action: 'getAuthStatus' });

    if (response.success) {
      authState.isAuthenticated = response.isAuthenticated;
      authState.user = response.user;
      authState.isPremium = response.premiumStatus?.isPremium || false;
      authState.subscriptionType = response.premiumStatus?.subscriptionType || null;

      updateAuthUI();
    }
  } catch (error) {
    console.error('Error loading auth status:', error);
  } finally {
    showAuthLoading(false);
  }
}

/**
 * Show/hide auth loading state
 */
function showAuthLoading(show) {
  const loading = document.getElementById('authLoading');
  const signedOut = document.getElementById('signedOutState');
  const signedIn = document.getElementById('signedInState');

  if (show) {
    loading.classList.remove('hidden');
    signedOut.classList.add('hidden');
    signedIn.classList.add('hidden');
  } else {
    loading.classList.add('hidden');
  }
}

/**
 * Update auth UI based on current state
 */
function updateAuthUI() {
  const signedOut = document.getElementById('signedOutState');
  const signedIn = document.getElementById('signedInState');
  const userEmail = document.getElementById('userEmail');
  const userBadge = document.getElementById('userBadge');
  const tierIndicator = document.getElementById('tierIndicator');

  if (authState.isAuthenticated && authState.user) {
    // Show signed-in state
    signedOut.classList.add('hidden');
    signedIn.classList.remove('hidden');

    // Display user email
    userEmail.textContent = authState.user.email || '';

    // Show premium badge if user is premium
    if (authState.isPremium) {
      userBadge.classList.remove('hidden');
    } else {
      userBadge.classList.add('hidden');
    }
  } else {
    // Show signed-out state
    signedOut.classList.remove('hidden');
    signedIn.classList.add('hidden');
  }

  // Update tier indicator
  updateTierIndicator(tierIndicator);

  // Update character limit based on premium status
  updateCharacterLimit();

  // Show/hide upgrade banner
  updateUpgradeBanner();
}

/**
 * Update tier indicator (Premium/Free)
 */
function updateTierIndicator(tierIndicator) {
  if (!tierIndicator) return;

  if (authState.isAuthenticated) {
    tierIndicator.classList.remove('hidden');

    if (authState.isPremium) {
      tierIndicator.textContent = '✨ PREMIUM';
      tierIndicator.classList.remove('free');
      tierIndicator.classList.add('premium');
    } else {
      tierIndicator.textContent = 'FREE TIER';
      tierIndicator.classList.remove('premium');
      tierIndicator.classList.add('free');
    }
  } else {
    // Hide tier indicator when not signed in
    tierIndicator.classList.add('hidden');
  }
}

/**
 * Update character limit for textarea
 */
function updateCharacterLimit() {
  const textarea = document.getElementById('inputText');

  if (authState.isPremium) {
    // Remove character limit for premium users
    textarea.removeAttribute('maxlength');
  } else {
    // Set 500 character limit for free users
    textarea.setAttribute('maxlength', '500');
  }
}

/**
 * Setup all event listeners
 */
function setupEventListeners() {
  // Auth events
  document.getElementById('signInBtn').addEventListener('click', handleSignIn);
  document.getElementById('signOutBtn').addEventListener('click', handleSignOut);

  // Upgrade button
  document.getElementById('upgradeBtn').addEventListener('click', handleUpgrade);

  // Tab switching
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // Theme toggle
  document.getElementById('themeToggle').addEventListener('click', toggleTheme);

  // Language toggle
  document.getElementById('langToggle').addEventListener('click', toggleLanguage);

  // Text tab events
  document.getElementById('inputText').addEventListener('input', updateCharCounter);
  document.getElementById('detectBtn').addEventListener('click', handleDetect);
  document.getElementById('removeBtn').addEventListener('click', handleRemove);

  // Document tab events
  document.getElementById('uploadArea').addEventListener('click', () => {
    handleDocumentUploadClick();
  });
  document.getElementById('fileInput').addEventListener('change', handleFileSelect);
  document.getElementById('clearFile')?.addEventListener('click', clearFile);
  document.getElementById('cleanDocBtn').addEventListener('click', handleCleanDocument);

  // Options link
  document.getElementById('optionsLink').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
}

/**
 * Handle sign-in button click
 */
async function handleSignIn() {
  try {
    showAuthLoading(true);

    // Send sign-in request to background
    const response = await chrome.runtime.sendMessage({ action: 'signIn' });

    if (response.success) {
      // Reload auth status
      await loadAuthStatus();
    } else {
      alert('Sign in failed: ' + (response.error || 'Unknown error'));
    }
  } catch (error) {
    console.error('Sign in error:', error);
    alert('Sign in failed. Please try again.');
  } finally {
    showAuthLoading(false);
  }
}

/**
 * Handle sign-out button click
 */
async function handleSignOut() {
  if (!confirm('Are you sure you want to sign out?')) {
    return;
  }

  try {
    showAuthLoading(true);

    // Send sign-out request to background
    const response = await chrome.runtime.sendMessage({ action: 'signOut' });

    if (response.success) {
      // Reset auth state
      authState.isAuthenticated = false;
      authState.user = null;
      authState.isPremium = false;
      authState.subscriptionType = null;

      // Update UI
      updateAuthUI();
      updateUI();
    } else {
      alert('Sign out failed: ' + (response.error || 'Unknown error'));
    }
  } catch (error) {
    console.error('Sign out error:', error);
    alert('Sign out failed. Please try again.');
  } finally {
    showAuthLoading(false);
  }
}

/**
 * Show/hide upgrade banner based on user status
 */
function updateUpgradeBanner() {
  const upgradeBanner = document.getElementById('upgradeBanner');

  if (!upgradeBanner) return;

  // Show banner for authenticated free users
  if (authState.isAuthenticated && !authState.isPremium) {
    upgradeBanner.classList.remove('hidden');
  } else {
    upgradeBanner.classList.add('hidden');
  }
}

/**
 * Handle upgrade button click
 */
async function handleUpgrade() {
  try {
    // Get the webapp URL from constants or use default
    const webappUrl = 'https://gpt-watermark-remover.com/pricing';

    // Open pricing page in new tab
    await chrome.tabs.create({ url: webappUrl });
  } catch (error) {
    console.error('Error opening pricing page:', error);
  }
}

/**
 * Handle document upload area click
 */
function handleDocumentUploadClick() {
  // Check if user needs to sign in first
  if (!authState.isAuthenticated) {
    alert('Please sign in to use document cleaning.');
    return;
  }

  // Check if user is premium for document upload
  if (!authState.isPremium) {
    const upgrade = confirm('Document cleaning is a premium feature. Would you like to upgrade?');
    if (upgrade) {
      handleUpgrade();
    }
    return;
  }

  // Premium user - allow file selection
  document.getElementById('fileInput').click();
}

/**
 * Switch between tabs
 */
function switchTab(tabName) {
  // Update tab buttons
  document.querySelectorAll('.tab').forEach(tab => {
    if (tab.dataset.tab === tabName) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });

  // Update tab content
  document.querySelectorAll('.tab-content').forEach(content => {
    if (content.id === `${tabName}-tab`) {
      content.classList.remove('hidden');
      content.classList.add('active');
    } else {
      content.classList.add('hidden');
      content.classList.remove('active');
    }
  });
}

/**
 * Toggle theme between light and dark mode
 */
async function toggleTheme() {
  const isDark = document.body.classList.contains('dark');

  if (isDark) {
    document.body.classList.remove('dark');
    await chrome.storage.sync.set({ theme: 'light' });
  } else {
    document.body.classList.add('dark');
    await chrome.storage.sync.set({ theme: 'dark' });
  }
}

/**
 * Toggle language between EN and DE
 */
async function toggleLanguage() {
  currentLocale = currentLocale === 'en' ? 'de' : 'en';
  await chrome.storage.sync.set({ locale: currentLocale });
  document.getElementById('langToggle').textContent = currentLocale.toUpperCase();
  updateUI();
}

/**
 * Update all UI text based on current locale
 */
function updateUI() {
  // Update language toggle
  document.getElementById('langToggle').textContent = currentLocale.toUpperCase();

  // Update titles
  document.getElementById('appTitle').textContent = getTranslation(currentLocale, 'appTitle');

  // Update tabs
  document.getElementById('textTabBtn').textContent = getTranslation(currentLocale, 'textTab');
  document.getElementById('documentTabBtn').textContent = getTranslation(currentLocale, 'documentTab');

  // Update text tab
  document.getElementById('inputText').placeholder = getTranslation(currentLocale, 'textPlaceholder');
  document.getElementById('detectBtnText').textContent = getTranslation(currentLocale, 'detectButton');
  document.getElementById('removeBtnText').textContent = getTranslation(currentLocale, 'removeButton');

  // Update document tab
  document.getElementById('uploadTitle').textContent = getTranslation(currentLocale, 'docUploadTitle');
  document.getElementById('cleanBtnText').textContent = getTranslation(currentLocale, 'docCleanButton');

  // Update character counter
  updateCharCounter();
}

/**
 * Update character counter
 */
function updateCharCounter() {
  const text = document.getElementById('inputText').value;
  const count = text.length;
  const counterEl = document.getElementById('charCount');

  if (authState.isPremium) {
    // Premium users have unlimited characters
    counterEl.textContent = `${count} characters (unlimited)`;
    counterEl.parentElement.classList.remove('warning');
  } else {
    // Free users have 500 character limit
    counterEl.textContent = getTranslation(currentLocale, 'charCount', { count });

    if (count >= 500) {
      counterEl.parentElement.classList.add('warning');
    } else {
      counterEl.parentElement.classList.remove('warning');
    }
  }
}

/**
 * Handle detect watermarks button click
 */
async function handleDetect() {
  const text = document.getElementById('inputText').value;

  if (!text.trim()) {
    alert(getTranslation(currentLocale, 'noText'));
    return;
  }

  // Check cooldown (skip for premium users)
  if (!authState.isPremium) {
    const cooldownRemaining = await getCooldownRemaining();
    if (cooldownRemaining > 0) {
      alert(getTranslation(currentLocale, 'cooldownMessage', { seconds: cooldownRemaining }));
      return;
    }
  }

  // Detect watermarks
  const result = detectWatermarks(text, authState.isPremium, true);

  // Show results
  const resultText = getTranslation(currentLocale, 'resultsFound', { count: result.count });
  document.getElementById('resultText').textContent = resultText;
  document.getElementById('results').classList.remove('hidden');

  // Enable remove button if watermarks found
  if (result.count > 0) {
    document.getElementById('removeBtn').disabled = false;
  }

  // Update text if modified (secret watermark added)
  if (result.modifiedText && result.modifiedText !== text) {
    document.getElementById('inputText').value = result.modifiedText;
  }

  // Start cooldown (only for free users)
  if (!authState.isPremium) {
    await startCooldown();
  }

  // Update statistics
  await updateStatistics('detections', 1);
  await updateStatistics('characters', text.length);
}

/**
 * Handle remove watermarks button click
 */
async function handleRemove() {
  const text = document.getElementById('inputText').value;
  const cleaned = removeWatermarks(text);

  // Copy to clipboard
  try {
    await navigator.clipboard.writeText(cleaned);
    alert(getTranslation(currentLocale, 'copied'));

    // Update statistics
    await updateStatistics('cleanings', 1);
  } catch (error) {
    console.error('Error copying to clipboard:', error);
    alert('Failed to copy to clipboard');
  }
}

/**
 * Cooldown management
 */
async function startCooldown() {
  const endTime = Date.now() + (COOLDOWN_SECONDS * 1000);
  await chrome.storage.local.set({ cooldown_end_timestamp: endTime });

  document.getElementById('detectBtn').disabled = true;
  document.getElementById('cooldownWarning').classList.remove('hidden');

  startCooldownTimer();
}

async function checkCooldown() {
  // Premium users don't have cooldown
  if (authState.isPremium) {
    document.getElementById('cooldownWarning').classList.add('hidden');
    return;
  }

  const remaining = await getCooldownRemaining();
  if (remaining > 0) {
    document.getElementById('detectBtn').disabled = true;
    document.getElementById('cooldownWarning').classList.remove('hidden');
    startCooldownTimer();
  }
}

async function getCooldownRemaining() {
  try {
    const data = await chrome.storage.local.get('cooldown_end_timestamp');
    if (!data.cooldown_end_timestamp) return 0;

    const remaining = Math.ceil((data.cooldown_end_timestamp - Date.now()) / 1000);
    return Math.max(0, remaining);
  } catch (error) {
    console.error('Error getting cooldown:', error);
    return 0;
  }
}

function startCooldownTimer() {
  if (cooldownInterval) clearInterval(cooldownInterval);

  cooldownInterval = setInterval(async () => {
    const remaining = await getCooldownRemaining();

    if (remaining <= 0) {
      clearInterval(cooldownInterval);
      document.getElementById('detectBtn').disabled = false;
      document.getElementById('cooldownWarning').classList.add('hidden');
    } else {
      document.getElementById('cooldownTimer').textContent = remaining;
      const message = getTranslation(currentLocale, 'cooldownMessage', { seconds: remaining });
      document.getElementById('cooldownText').innerHTML = message;
    }
  }, 1000);
}

/**
 * File handling for document cleaning
 */
function handleFileSelect(event) {
  const file = event.target.files[0];
  if (!file) return;

  selectedFile = file;

  // Show file info
  document.getElementById('fileName').textContent = file.name;
  document.getElementById('fileInfo').classList.remove('hidden');
  document.getElementById('cleanDocBtn').disabled = false;
}

function clearFile() {
  selectedFile = null;
  document.getElementById('fileInput').value = '';
  document.getElementById('fileInfo').classList.add('hidden');
  document.getElementById('cleanDocBtn').disabled = true;
}

/**
 * Handle document cleaning
 */
async function handleCleanDocument() {
  if (!selectedFile) {
    alert(getTranslation(currentLocale, 'selectFile'));
    return;
  }

  // Double-check premium status (security check)
  if (!authState.isPremium) {
    alert('Document cleaning is a premium feature. Please upgrade to continue.');
    handleUpgrade();
    return;
  }

  // Show progress
  document.getElementById('progress').classList.remove('hidden');
  document.getElementById('cleanDocBtn').disabled = true;

  try {
    const fileName = selectedFile.name.toLowerCase();

    // Progress callback
    const onProgress = (message) => {
      document.getElementById('progressText').textContent = message;
    };

    // Clean based on file type
    if (fileName.endsWith('.docx')) {
      await cleanDocx(selectedFile, onProgress);
    } else if (fileName.endsWith('.pages')) {
      await cleanPages(selectedFile, onProgress);
    } else {
      throw new Error('Unsupported file type');
    }

    alert(getTranslation(currentLocale, 'docSuccess'));

    // Update statistics
    await updateStatistics('cleanings', 1);

    // Clear file selection
    clearFile();

  } catch (error) {
    console.error('Error cleaning document:', error);
    alert(getTranslation(currentLocale, 'docError') + ': ' + error.message);
  } finally {
    document.getElementById('progress').classList.add('hidden');
    document.getElementById('cleanDocBtn').disabled = false;
  }
}

/**
 * Update statistics in storage
 */
async function updateStatistics(key, increment) {
  try {
    const statKey = `total_${key}`;
    const data = await chrome.storage.local.get(statKey);
    const currentValue = data[statKey] || 0;
    await chrome.storage.local.set({ [statKey]: currentValue + increment });
  } catch (error) {
    console.error('Error updating statistics:', error);
  }
}
