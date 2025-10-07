const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware');

// GET /api/ads - Get all ads with pagination
router.get('/', async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        const result = await new Promise((resolve, reject) => {
            db.all(`
                SELECT a.*, c.name as company_name, c.city as company_city
                FROM ads a
                JOIN companies c ON a.company_id = c.id
                ORDER BY a.created_at DESC
                LIMIT ? OFFSET ?
            `, [limit, offset], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        const countResult = await new Promise((resolve, reject) => {
            db.get('SELECT COUNT(*) as total FROM ads', (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        const total = countResult.total;

        res.json({
            ads: result,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('Error fetching ads:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/ads/:id - Get specific ad with company details
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const result = await new Promise((resolve, reject) => {
            db.get(`
                SELECT a.*, c.name as company_name, c.city as company_city, c.website as company_website
                FROM ads a
                JOIN companies c ON a.company_id = c.id
                WHERE a.id = ?
            `, [id], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!result) {
            return res.status(404).json({ error: 'Ad not found' });
        }

        res.json(result);
    } catch (error) {
        console.error('Error fetching ad:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/ads - Create new ad (admin or business user for their company)
router.post('/', requireAuth, async (req, res) => {
    try {
        const { company_id, title, short_desc, full_desc, wage, location, working_time, soft_skills, hard_skills } = req.body;

        // Check authorization: admin can create for any company, business user only for their company
        if (req.user.role !== 'admin') {
            if (req.user.role !== 'business' || !req.user.company_id) {
                return res.status(403).json({ error: 'Only business users can create job ads' });
            }
            if (req.user.company_id !== company_id) {
                return res.status(403).json({ error: 'You can only create ads for your own company' });
            }
        }

        // Generate unique ad ID
        const adId = `ad-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        const result = await new Promise((resolve, reject) => {
            db.run(`
                INSERT INTO ads (id, company_id, title, short_desc, full_desc, wage, location, working_time, soft_skills, hard_skills)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [adId, company_id, title, short_desc, full_desc, wage, location, working_time, soft_skills, hard_skills], function(err) {
                if (err) reject(err);
                else {
                    // Get the inserted row
                    db.get('SELECT * FROM ads WHERE id = ?', [adId], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                }
            });
        });

        res.status(201).json(result);
    } catch (error) {
        console.error('Error creating ad:', error);
        console.error('Error details:', error.message);
        console.error('Stack:', error.stack);
        res.status(500).json({ error: 'Internal server error: ' + error.message });
    }
});

// PUT /api/ads/:id - Update ad (admin or business user for their company)
router.put('/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { company_id, title, short_desc, full_desc, wage, location, working_time, soft_skills, hard_skills } = req.body;

        // Check if ad exists and get its company_id
        const existingAd = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM ads WHERE id = ?', [id], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!existingAd) {
            return res.status(404).json({ error: 'Ad not found' });
        }

        // Check authorization
        if (req.user.role !== 'admin') {
            if (req.user.role !== 'business' || !req.user.company_id) {
                return res.status(403).json({ error: 'Only business users can update job ads' });
            }
            if (req.user.company_id !== existingAd.company_id) {
                return res.status(403).json({ error: 'You can only update ads for your own company' });
            }
        }

        const result = await new Promise((resolve, reject) => {
            db.run(`
                UPDATE ads
                SET company_id = ?, title = ?, short_desc = ?, full_desc = ?,
                    wage = ?, location = ?, working_time = ?, soft_skills = ?, hard_skills = ?
                WHERE id = ?
            `, [company_id, title, short_desc, full_desc, wage, location, working_time, soft_skills, hard_skills, id], function(err) {
                if (err) reject(err);
                else {
                    // Get the updated row
                    db.get('SELECT * FROM ads WHERE id = ?', [id], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                }
            });
        });

        res.json(result);
    } catch (error) {
        console.error('Error updating ad:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /api/ads/:id - Delete ad (admin or business user for their company)
router.delete('/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;

        // Check if ad exists and get its company_id
        const existingAd = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM ads WHERE id = ?', [id], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!existingAd) {
            return res.status(404).json({ error: 'Ad not found' });
        }

        // Check authorization
        if (req.user.role !== 'admin') {
            if (req.user.role !== 'business' || !req.user.company_id) {
                return res.status(403).json({ error: 'Only business users can delete job ads' });
            }
            if (req.user.company_id !== existingAd.company_id) {
                return res.status(403).json({ error: 'You can only delete ads for your own company' });
            }
        }

        const result = await new Promise((resolve, reject) => {
            db.run('DELETE FROM ads WHERE id = ?', [id], function(err) {
                if (err) reject(err);
                else {
                    resolve({ message: 'Ad deleted successfully' });
                }
            });
        });

        res.json(result);
    } catch (error) {
        console.error('Error deleting ad:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
