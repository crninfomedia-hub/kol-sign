import express from 'express';
import { dbAsync } from '../database.js';
import { signContract } from '../utils/pdf.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = express.Router();

// Get contract info by access token (for signing page)
router.get('/:token', async (req, res) => {
  try {
    const contract = await dbAsync.get(`
      SELECT * FROM contracts WHERE access_token = ?
    `, [req.params.token]);

    if (!contract) {
      return res.status(404).json({ error: 'Contract not found or link is invalid' });
    }

    if (contract.status === 'signed') {
      return res.status(400).json({ error: 'This contract has already been signed' });
    }

    // Get signature fields
    const fields = await dbAsync.all(`
      SELECT * FROM signature_fields WHERE contract_id = ?
    `, [contract.id]);

    res.json({
      id: contract.id,
      title: contract.title,
      status: contract.status,
      originalFile: contract.original_file,
      fields: fields.map(f => ({
        id: f.id,
        pageNumber: f.page_number,
        x: f.x,
        y: f.y,
        width: f.width,
        height: f.height,
        type: f.type,
        signerName: f.signer_name,
        signedAt: f.signed_at
      }))
    });
  } catch (error) {
    console.error('Error fetching contract for signing:', error);
    res.status(500).json({ error: 'Failed to load contract' });
  }
});

// Submit signature
router.post('/:token', async (req, res) => {
  try {
    const { fieldId, signatureData } = req.body;

    // Get contract
    const contract = await dbAsync.get(`
      SELECT * FROM contracts WHERE access_token = ?
    `, [req.params.token]);

    if (!contract) {
      return res.status(404).json({ error: 'Contract not found' });
    }

    if (contract.status === 'signed') {
      return res.status(400).json({ error: 'Contract already signed' });
    }

    // Update signature field with signature data
    await dbAsync.run(`
      UPDATE signature_fields 
      SET signature_data = ?, signed_at = CURRENT_TIMESTAMP 
      WHERE id = ? AND contract_id = ?
    `, [signatureData, fieldId, contract.id]);

    // Check if all fields are signed
    const unsignedFields = await dbAsync.get(`
      SELECT COUNT(*) as count FROM signature_fields 
      WHERE contract_id = ? AND signature_data IS NULL
    `, [contract.id]);

    // If all fields signed, generate final PDF
    if (unsignedFields.count === 0) {
      // Get all signature fields
      const fields = await dbAsync.all(`
        SELECT * FROM signature_fields WHERE contract_id = ?
      `, [contract.id]);

      // Generate signed PDF
      const signedFilePath = await signContract(
        join(__dirname, '..', contract.original_file),
        fields
      );

      // Update contract status
      await dbAsync.run(`
        UPDATE contracts SET status = ?, signed_file = ? WHERE id = ?
      `, ['signed', signedFilePath, contract.id]);

      return res.json({ 
        success: true, 
        signed: true,
        downloadUrl: signedFilePath
      });
    }

    res.json({ success: true, signed: false });
  } catch (error) {
    console.error('Error submitting signature:', error);
    res.status(500).json({ error: 'Failed to submit signature' });
  }
});

export default router;
