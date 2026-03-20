import express from 'express';
import multer from 'multer';
import { nanoid } from 'nanoid';
import { dbAsync } from '../database.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, join(__dirname, '..', 'uploads'));
  },
  filename: function (req, file, cb) {
    const uniqueName = `${nanoid()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage: storage });

// Get all contracts
router.get('/', async (req, res) => {
  try {
    const contracts = await dbAsync.all(`
      SELECT * FROM contracts 
      ORDER BY created_at DESC
    `);
    res.json(contracts);
  } catch (error) {
    console.error('Error fetching contracts:', error);
    res.status(500).json({ error: 'Failed to fetch contracts' });
  }
});

// Get single contract by ID
router.get('/:id', async (req, res) => {
  try {
    const contract = await dbAsync.get(`
      SELECT * FROM contracts WHERE id = ?
    `, [req.params.id]);
    
    if (!contract) {
      return res.status(404).json({ error: 'Contract not found' });
    }

    // Get signature fields
    const fields = await dbAsync.all(`
      SELECT * FROM signature_fields WHERE contract_id = ?
    `, [req.params.id]);

    res.json({ ...contract, fields });
  } catch (error) {
    console.error('Error fetching contract:', error);
    res.status(500).json({ error: 'Failed to fetch contract' });
  }
});

// Create new contract with PDF upload
router.post('/', upload.single('file'), async (req, res) => {
  try {
    const { title } = req.body;
    const id = nanoid();
    const accessToken = nanoid(10);
    
    const originalFile = req.file ? `/uploads/${req.file.filename}` : null;

    await dbAsync.run(`
      INSERT INTO contracts (id, title, status, original_file, access_token)
      VALUES (?, ?, ?, ?, ?)
    `, [id, title || 'Untitled Contract', 'draft', originalFile, accessToken]);

    const contract = await dbAsync.get('SELECT * FROM contracts WHERE id = ?', [id]);
    res.status(201).json(contract);
  } catch (error) {
    console.error('Error creating contract:', error);
    res.status(500).json({ error: 'Failed to create contract' });
  }
});

// Update signature fields for a contract
router.put('/:id/fields', async (req, res) => {
  try {
    const { fields } = req.body;
    const contractId = req.params.id;

    // Delete existing fields
    await dbAsync.run('DELETE FROM signature_fields WHERE contract_id = ?', [contractId]);

    // Insert new fields
    for (const field of fields) {
      await dbAsync.run(`
        INSERT INTO signature_fields (id, contract_id, page_number, x, y, width, height, type, signer_name, label)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [nanoid(), contractId, field.pageNumber, field.x, field.y, field.width, field.height, field.type || 'signature', field.signerName || '', field.label || '']);
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error updating fields:', error);
    res.status(500).json({ error: 'Failed to update signature fields' });
  }
});

// Send contract for signing (generate access link)
router.post('/:id/send', async (req, res) => {
  try {
    const contract = await dbAsync.get('SELECT * FROM contracts WHERE id = ?', [req.params.id]);
    
    if (!contract) {
      return res.status(404).json({ error: 'Contract not found' });
    }

    // Update status to sent
    await dbAsync.run('UPDATE contracts SET status = ? WHERE id = ?', ['sent', req.params.id]);

    // Use environment variable for frontend URL, fallback to localhost
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const signUrl = `${frontendUrl}/sign/${contract.access_token}`;
    
    res.json({ 
      success: true, 
      signUrl,
      accessToken: contract.access_token
    });
  } catch (error) {
    console.error('Error sending contract:', error);
    res.status(500).json({ error: 'Failed to send contract' });
  }
});

// Delete contract
router.delete('/:id', async (req, res) => {
  try {
    await dbAsync.run('DELETE FROM signature_fields WHERE contract_id = ?', [req.params.id]);
    await dbAsync.run('DELETE FROM contracts WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting contract:', error);
    res.status(500).json({ error: 'Failed to delete contract' });
  }
});

export default router;
