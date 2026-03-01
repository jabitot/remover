/**
 * Apple Pages Document Cleaning Logic
 * Ported from src/utils/pagesCleaner.ts
 * Adapted to use Chrome Downloads API instead of file-saver
 */

/**
 * Extracts and cleans text from Pages XML content
 * Handles both modern (index.xml) and legacy (index.apxl) formats
 * @param {string} xml - XML content
 * @returns {string} - Cleaned XML
 */
function extractAndCleanXml(xml) {
  if (!xml) return xml;

  // Pages uses various XML tags for text content
  let cleanedXml = xml;

  // Pattern 1: Handle <sf:text>content</sf:text>
  const sfTextRegex = /<sf:text(?:\s+[^>]*)?>([^<]*)<\/sf:text>/g;
  cleanedXml = cleanedXml.replace(sfTextRegex, (match, textContent) => {
    if (!textContent) return match;
    const cleanedText = removeWatermarks(textContent);
    return match.replace(textContent, cleanedText);
  });

  // Pattern 2: Handle text within CDATA sections
  const cdataRegex = /<!\[CDATA\[(.*?)\]\]>/gs;
  cleanedXml = cleanedXml.replace(cdataRegex, (match, textContent) => {
    if (!textContent) return match;
    const cleanedText = removeWatermarks(textContent);
    return `<![CDATA[${cleanedText}]]>`;
  });

  // Pattern 3: Handle text in property list string values
  const stringRegex = /<string(?:\s+[^>]*)?>([^<]*)<\/string>/g;
  cleanedXml = cleanedXml.replace(stringRegex, (match, textContent) => {
    if (!textContent) return match;
    const cleanedText = removeWatermarks(textContent);
    return match.replace(textContent, cleanedText);
  });

  // Pattern 4: Handle <sf:p> paragraph tags
  const paragraphRegex = /<sf:p(?:\s+[^>]*)?>([^<]*)<\/sf:p>/g;
  cleanedXml = cleanedXml.replace(paragraphRegex, (match, textContent) => {
    if (!textContent) return match;
    const cleanedText = removeWatermarks(textContent);
    return match.replace(textContent, cleanedText);
  });

  // Pattern 5: Handle <sf:span> tags
  const spanRegex = /<sf:span(?:\s+[^>]*)?>([^<]*)<\/sf:span>/g;
  cleanedXml = cleanedXml.replace(spanRegex, (match, textContent) => {
    if (!textContent) return match;
    const cleanedText = removeWatermarks(textContent);
    return match.replace(textContent, cleanedText);
  });

  return cleanedXml;
}

/**
 * Cleans a Pages file by removing watermarks from all text content
 * @param {File} file - The Pages file to clean
 * @param {Function} onProgress - Optional callback for progress updates
 * @returns {Promise<void>} - Resolves when the cleaned file is downloaded
 */
async function cleanPages(file, onProgress) {
  try {
    // Step 1: Validate file type
    if (!file.name.toLowerCase().endsWith('.pages')) {
      throw new Error('Invalid file type. Please upload a .pages file.');
    }

    onProgress?.('Reading document...');

    // Step 2: Load the Pages file as a ZIP archive
    const zip = await JSZip.loadAsync(file);

    onProgress?.('Scanning for invisible characters...');

    let filesProcessed = 0;
    let mainContentFound = false;

    // Modern Pages (iWork '09 and later) uses index.zip containing index.xml
    const indexZipFile = zip.file('index.zip');
    if (indexZipFile) {
      // Extract the nested index.zip
      const indexZipData = await indexZipFile.async('arraybuffer');
      const indexZip = await JSZip.loadAsync(indexZipData);

      // Process index.xml inside index.zip
      const indexXmlFile = indexZip.file('index.xml');
      if (indexXmlFile) {
        const indexXml = await indexXmlFile.async('string');
        const cleanedIndexXml = extractAndCleanXml(indexXml);

        // Replace the cleaned index.xml back into index.zip
        indexZip.file('index.xml', cleanedIndexXml);

        // Regenerate index.zip and replace in main archive
        const newIndexZipBlob = await indexZip.generateAsync({
          type: 'arraybuffer',
          compression: 'DEFLATE',
          compressionOptions: { level: 9 }
        });

        zip.file('index.zip', newIndexZipBlob);
        filesProcessed++;
        mainContentFound = true;
      }
    }

    // Legacy Pages (iWork '08 and earlier) uses index.apxl
    const indexApxlFile = zip.file('index.apxl');
    if (indexApxlFile && !mainContentFound) {
      const indexApxl = await indexApxlFile.async('string');
      const cleanedIndexApxl = extractAndCleanXml(indexApxl);
      zip.file('index.apxl', cleanedIndexApxl);
      filesProcessed++;
      mainContentFound = true;
    }

    // Some Pages versions use index.xml directly in root
    const rootIndexXmlFile = zip.file('index.xml');
    if (rootIndexXmlFile && !mainContentFound) {
      const rootIndexXml = await rootIndexXmlFile.async('string');
      const cleanedRootIndexXml = extractAndCleanXml(rootIndexXml);
      zip.file('index.xml', cleanedRootIndexXml);
      filesProcessed++;
      mainContentFound = true;
    }

    if (!mainContentFound) {
      throw new Error('Could not find document content. The file may be corrupted or use an unsupported Pages format.');
    }

    onProgress?.('Repacking document...');

    // Step 4: Generate the cleaned Pages file
    const cleanedBlob = await zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.apple.pages',
      compression: 'DEFLATE',
      compressionOptions: {
        level: 9 // Maximum compression
      }
    });

    // Step 5: Trigger download using Chrome Downloads API
    const originalName = file.name.replace(/\.pages$/i, '');
    const cleanedFileName = `${originalName}_cleaned.pages`;

    onProgress?.('Download ready!');

    // Create object URL and trigger download
    const url = URL.createObjectURL(cleanedBlob);

    // Use Chrome Downloads API if available (in extension context)
    if (typeof chrome !== 'undefined' && chrome.downloads) {
      chrome.downloads.download({
        url: url,
        filename: cleanedFileName,
        saveAs: true
      }, (downloadId) => {
        // Revoke URL after download starts
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
    } else {
      // Fallback for testing in browser console
      const a = document.createElement('a');
      a.href = url;
      a.download = cleanedFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

  } catch (error) {
    // Enhanced error messages for better user feedback
    if (error.message.includes('not a valid zip file')) {
      throw new Error('The file appears to be corrupted or is not a valid .pages document.');
    } else if (error.message.includes('Encrypted')) {
      throw new Error('Cannot process password-protected documents. Please remove protection first.');
    } else {
      throw error;
    }
  }
}

/**
 * Validates if a file is a valid Pages file
 * @param {File} file - The file to validate
 * @returns {boolean} - true if valid, false otherwise
 */
function isValidPagesFile(file) {
  // Check file extension
  if (!file.name.toLowerCase().endsWith('.pages')) {
    return false;
  }

  // Check MIME type if available
  const validMimeTypes = [
    'application/vnd.apple.pages',
    'application/x-iwork-pages-sffpages',
    'application/octet-stream',
    'application/zip'
  ];

  if (file.type && !validMimeTypes.includes(file.type)) {
    return false;
  }

  return true;
}

/**
 * Gets file size in a human-readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} - Human-readable size
 */
function getReadableFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

// Export for use in popup
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    extractAndCleanXml,
    cleanPages,
    isValidPagesFile,
    getReadableFileSize
  };
}
