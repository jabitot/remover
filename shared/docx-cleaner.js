/**
 * DOCX Document Cleaning Logic
 * Ported from src/utils/docxCleaner.ts
 * Adapted to use Chrome Downloads API instead of file-saver
 */

/**
 * Extracts and cleans text from XML content
 * Finds all <w:t> elements and removes watermarks from their text content
 * @param {string} xml - XML content
 * @returns {string} - Cleaned XML
 */
function extractAndCleanXml(xml) {
  if (!xml) return xml;

  // Regular expression to find all <w:t> elements with their content
  // This matches: <w:t>text content</w:t> or <w:t xml:space="preserve">text</w:t>
  const wtRegex = /<w:t(?:\s+[^>]*)?>([^<]*)<\/w:t>/g;

  // Replace each <w:t> element's content with the cleaned version
  const cleanedXml = xml.replace(wtRegex, (match, textContent) => {
    // Only clean if there's actual text content
    if (!textContent) return match;

    // Apply watermark removal to the text content
    // Note: removeWatermarks is imported from watermark-core.js in the HTML
    const cleanedText = removeWatermarks(textContent);

    // Preserve the original XML structure, only replace the text content
    return match.replace(textContent, cleanedText);
  });

  return cleanedXml;
}

/**
 * Cleans a DOCX file by removing watermarks from all text content
 * @param {File} file - The DOCX file to clean
 * @param {Function} onProgress - Optional callback for progress updates
 * @returns {Promise<void>} - Resolves when the cleaned file is downloaded
 */
async function cleanDocx(file, onProgress) {
  try {
    // Step 1: Validate file type
    if (!file.name.toLowerCase().endsWith('.docx')) {
      throw new Error('Invalid file type. Please upload a .docx file.');
    }

    onProgress?.('Reading document...');

    // Step 2: Load the DOCX file as a ZIP archive using JSZip
    const zip = await JSZip.loadAsync(file);

    onProgress?.('Scanning for invisible characters...');

    // Step 3: Find and process all XML files that may contain text
    const wordFolder = zip.folder('word');
    if (!wordFolder) {
      throw new Error('Invalid DOCX structure. Could not find word folder.');
    }

    let filesProcessed = 0;

    // Process document.xml (main content)
    const documentXmlFile = zip.file('word/document.xml');
    if (documentXmlFile) {
      const documentXml = await documentXmlFile.async('string');
      const cleanedDocumentXml = extractAndCleanXml(documentXml);
      zip.file('word/document.xml', cleanedDocumentXml);
      filesProcessed++;
    }

    // Process header files (header1.xml, header2.xml, etc.)
    const headerFiles = Object.keys(zip.files).filter(name =>
      name.match(/^word\/header\d*\.xml$/)
    );
    for (const headerFile of headerFiles) {
      const fileObj = zip.file(headerFile);
      if (fileObj) {
        const headerXml = await fileObj.async('string');
        const cleanedHeaderXml = extractAndCleanXml(headerXml);
        zip.file(headerFile, cleanedHeaderXml);
        filesProcessed++;
      }
    }

    // Process footer files (footer1.xml, footer2.xml, etc.)
    const footerFiles = Object.keys(zip.files).filter(name =>
      name.match(/^word\/footer\d*\.xml$/)
    );
    for (const footerFile of footerFiles) {
      const fileObj = zip.file(footerFile);
      if (fileObj) {
        const footerXml = await fileObj.async('string');
        const cleanedFooterXml = extractAndCleanXml(footerXml);
        zip.file(footerFile, cleanedFooterXml);
        filesProcessed++;
      }
    }

    // Process footnotes.xml (if it exists)
    const footnotesFile = zip.file('word/footnotes.xml');
    if (footnotesFile) {
      const footnotesXml = await footnotesFile.async('string');
      const cleanedFootnotesXml = extractAndCleanXml(footnotesXml);
      zip.file('word/footnotes.xml', cleanedFootnotesXml);
      filesProcessed++;
    }

    // Process endnotes.xml (if it exists)
    const endnotesFile = zip.file('word/endnotes.xml');
    if (endnotesFile) {
      const endnotesXml = await endnotesFile.async('string');
      const cleanedEndnotesXml = extractAndCleanXml(endnotesXml);
      zip.file('word/endnotes.xml', cleanedEndnotesXml);
      filesProcessed++;
    }

    // Process comments.xml (if it exists)
    const commentsFile = zip.file('word/comments.xml');
    if (commentsFile) {
      const commentsXml = await commentsFile.async('string');
      const cleanedCommentsXml = extractAndCleanXml(commentsXml);
      zip.file('word/comments.xml', cleanedCommentsXml);
      filesProcessed++;
    }

    onProgress?.('Repacking document...');

    // Step 4: Generate the cleaned DOCX file
    const cleanedBlob = await zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      compression: 'DEFLATE',
      compressionOptions: {
        level: 9 // Maximum compression
      }
    });

    // Step 5: Trigger download using Chrome Downloads API
    const originalName = file.name.replace(/\.docx$/i, '');
    const cleanedFileName = `${originalName}_cleaned.docx`;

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
      throw new Error('The file appears to be corrupted or is not a valid .docx document.');
    } else if (error.message.includes('Encrypted')) {
      throw new Error('Cannot process password-protected documents. Please remove protection first.');
    } else {
      throw error;
    }
  }
}

/**
 * Validates if a file is a valid DOCX file
 * @param {File} file - The file to validate
 * @returns {boolean} - true if valid, false otherwise
 */
function isValidDocxFile(file) {
  // Check file extension
  if (!file.name.toLowerCase().endsWith('.docx')) {
    return false;
  }

  // Check MIME type if available
  const validMimeTypes = [
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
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
    cleanDocx,
    isValidDocxFile,
    getReadableFileSize
  };
}
