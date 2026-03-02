import { PDFDocument } from 'pdf-lib';
import { nanoid } from 'nanoid';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join, basename } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const signedDir = join(__dirname, '..', 'signed');

// Ensure signed directory exists
async function ensureSignedDir() {
  if (!existsSync(signedDir)) {
    await mkdir(signedDir, { recursive: true });
  }
}

/**
 * Sign a contract by embedding signature images into the PDF
 * @param {string} originalPdfPath - Path to the original PDF file
 * @param {Array} signatureFields - Array of signature field objects
 * @returns {Promise<string>} - Path to the signed PDF file
 */
export async function signContract(originalPdfPath, signatureFields) {
  try {
    await ensureSignedDir();

    // Read the original PDF
    const pdfBytes = await readFile(originalPdfPath);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    
    const pages = pdfDoc.getPages();

    // Process each signature field
    for (const field of signatureFields) {
      if (!field.signature_data) continue;

      // Get the page (0-indexed)
      const pageIndex = field.page_number - 1;
      if (pageIndex < 0 || pageIndex >= pages.length) continue;

      const page = pages[pageIndex];
      const { width: pageWidth, height: pageHeight } = page.getSize();

      // Convert base64 PNG to bytes
      const signatureBase64 = field.signature_data.replace(/^data:image\/png;base64,/, '');
      const signatureBytes = Buffer.from(signatureBase64, 'base64');

      // Embed the signature image
      const signatureImage = await pdfDoc.embedPng(signatureBytes);

      // Calculate position (PDF coordinates have origin at bottom-left)
      // The field coordinates from frontend are in PDF point units
      // We need to flip Y coordinate (PDF Y = pageHeight - webY - height)
      const pdfX = field.x;
      const pdfY = pageHeight - field.y - field.height;

      // Draw the signature on the page
      page.drawImage(signatureImage, {
        x: pdfX,
        y: pdfY,
        width: field.width,
        height: field.height,
      });
    }

    // Save the signed PDF
    const signedPdfBytes = await pdfDoc.save();
    
    // Generate output filename
    const originalName = basename(originalPdfPath);
    const signedFileName = `signed-${nanoid()}-${originalName}`;
    const signedFilePath = join(signedDir, signedFileName);

    await writeFile(signedFilePath, signedPdfBytes);

    return `/signed/${signedFileName}`;
  } catch (error) {
    console.error('Error signing contract:', error);
    throw error;
  }
}

/**
 * Get PDF page count and dimensions
 * @param {string} pdfPath - Path to PDF file
 * @returns {Promise<Array>} - Array of page info objects
 */
export async function getPdfInfo(pdfPath) {
  try {
    const pdfBytes = await readFile(pdfPath);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    
    const pages = pdfDoc.getPages();
    return pages.map((page, index) => ({
      pageNumber: index + 1,
      width: page.getWidth(),
      height: page.getHeight()
    }));
  } catch (error) {
    console.error('Error getting PDF info:', error);
    throw error;
  }
}
