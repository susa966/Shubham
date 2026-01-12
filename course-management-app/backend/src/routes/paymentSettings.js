const express = require('express');
const db = require('../database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', (req, res) => {
  try {
    const settings = db.prepare('SELECT * FROM payment_settings WHERE id = ?').get('default');
    res.json({ settings: settings || { content: '' } });
  } catch (error) {
    console.error('Error fetching payment settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/', authenticateToken, requireAdmin, (req, res) => {
  try {
    const { content } = req.body;

    if (content === undefined) {
      return res.status(400).json({ error: 'Content is required' });
    }

    db.prepare(`
      UPDATE payment_settings 
      SET content = ?, updated_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `).run(content, 'default');

    const settings = db.prepare('SELECT * FROM payment_settings WHERE id = ?').get('default');
    res.json({ message: 'Payment settings updated successfully', settings });
  } catch (error) {
    console.error('Error updating payment settings:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
