const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware');

// GET /api/companies - Get all companies
router.get('/', async (req, res) => {
    try {
        const result = await new Promise((resolve, reject) => {
            db.all('SELECT * FROM companies ORDER BY name', (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        res.json(result);
    } catch (error) {
        console.error('Error fetching companies:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/companies/:id - Get specific company
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const result = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM companies WHERE id = ?', [id], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!result) {
            return res.status(404).json({ error: 'Company not found' });
        }

        res.json(result);
    } catch (error) {
        console.error('Error fetching company:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/companies - Create new company (admin only)
router.post('/', requireAdmin, async (req, res) => {
    try {
        const { name, city, website } = req.body;

        const result = await new Promise((resolve, reject) => {
            db.run(`
                INSERT INTO companies (name, city, website)
                VALUES (?, ?, ?)
            `, [name, city, website], function(err) {
                if (err) reject(err);
                else {
                    // Get the inserted row
                    db.get('SELECT * FROM companies WHERE id = ?', [this.lastID], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                }
            });
        });

        res.status(201).json(result);
    } catch (error) {
        console.error('Error creating company:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/companies/:id - Update company (admin only)
router.put('/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, city, website } = req.body;

        const result = await new Promise((resolve, reject) => {
            db.run(`
                UPDATE companies
                SET name = ?, city = ?, website = ?
                WHERE id = ?
            `, [name, city, website, id], function(err) {
                if (err) reject(err);
                else if (this.changes === 0) {
                    reject(new Error('Company not found'));
                } else {
                    // Get the updated row
                    db.get('SELECT * FROM companies WHERE id = ?', [id], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                }
            });
        });

        res.json(result);
    } catch (error) {
        console.error('Error updating company:', error);
        if (error.message === 'Company not found') {
            res.status(404).json({ error: 'Company not found' });
        } else {
            res.status(500).json({ error: 'Internal server error' });
        }
    }
});

// DELETE /api/companies/:id - Delete company (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await new Promise((resolve, reject) => {
            db.run('DELETE FROM companies WHERE id = ?', [id], function(err) {
                if (err) reject(err);
                else if (this.changes === 0) {
                    reject(new Error('Company not found'));
                } else {
                    resolve({ message: 'Company deleted successfully' });
                }
            });
        });

        res.json(result);
    } catch (error) {
        console.error('Error deleting company:', error);
        if (error.message === 'Company not found') {
            res.status(404).json({ error: 'Company not found' });
        } else {
            res.status(500).json({ error: 'Internal server error' });
        }
    }
});

module.exports = router;
