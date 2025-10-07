const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware');

// GET /api/applications - Get applications (admin only or own applications)
router.get('/', requireAuth, async (req, res) => {
    try {
        let query;
        let params;

        if (req.user.role === 'admin') {
            // Admin gets all applications
            query = `
                SELECT a.*, ad.title as ad_title, ad.company_id,
                       u.email as applicant_email, u.full_name as applicant_name,
                       c.name as company_name
                FROM applications a
                JOIN ads ad ON a.ad_id = ad.id
                JOIN users u ON a.applicant_id = u.id
                JOIN companies c ON ad.company_id = c.id
                ORDER BY a.created_at DESC
            `;
            params = [];
        } else if (req.user.role === 'business' && req.user.company_id) {
            // Business users get applications for their company's jobs
            query = `
                SELECT a.*, ad.title as ad_title, ad.company_id,
                       u.email as applicant_email, u.full_name as applicant_name,
                       c.name as company_name
                FROM applications a
                JOIN ads ad ON a.ad_id = ad.id
                JOIN users u ON a.applicant_id = u.id
                JOIN companies c ON ad.company_id = c.id
                WHERE ad.company_id = ?
                ORDER BY a.created_at DESC
            `;
            params = [req.user.company_id];
        } else {
            // Regular users get only their own applications
            query = `
                SELECT a.*, ad.title as ad_title, ad.company_id,
                       c.name as company_name
                FROM applications a
                JOIN ads ad ON a.ad_id = ad.id
                JOIN companies c ON ad.company_id = c.id
                WHERE a.applicant_id = ?
                ORDER BY a.created_at DESC
            `;
            params = [req.user.id];
        }

        const result = await new Promise((resolve, reject) => {
            db.all(query, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        res.json(result);
    } catch (error) {
        console.error('Error fetching applications:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/applications - Create new application
router.post('/', requireAuth, async (req, res) => {
    try {
        const { ad_id, message } = req.body;

        // Check if ad exists
        const adResult = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM ads WHERE id = ?', [ad_id], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!adResult) {
            return res.status(404).json({ error: 'Ad not found' });
        }

        // Check if user already applied to this ad
        const existingResult = await new Promise((resolve, reject) => {
            db.get(
                'SELECT * FROM applications WHERE ad_id = ? AND applicant_id = ?',
                [ad_id, req.user.id], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (existingResult) {
            return res.status(400).json({ error: 'You have already applied to this job' });
        }

        // Generate unique application ID
        const applicationId = `app-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Create application
        const result = await new Promise((resolve, reject) => {
            db.run(`
                INSERT INTO applications (id, ad_id, applicant_id, message)
                VALUES (?, ?, ?, ?)
            `, [applicationId, ad_id, req.user.id, message], function(err) {
                if (err) reject(err);
                else {
                    // Get the inserted application
                    db.get('SELECT * FROM applications WHERE id = ?', [applicationId], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                }
            });
        });

        // Generate unique email ID
        const emailId = `email-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Log application email
        await new Promise((resolve, reject) => {
            db.run(`
                INSERT INTO application_emails (id, application_id, email_type, content)
                VALUES (?, ?, ?, ?)
            `, [emailId, result.id, 'application_submitted', `Application submitted for job: ${adResult.title}`], (err) => {
                if (err) reject(err);
                else resolve();
            });
        });

        res.status(201).json(result);
    } catch (error) {
        console.error('Error creating application:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/applications/:id - Update application status (admin only)
router.put('/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const result = await new Promise((resolve, reject) => {
            db.run(`
                UPDATE applications
                SET status = ?
                WHERE id = ?
            `, [status, id], function(err) {
                if (err) reject(err);
                else if (this.changes === 0) {
                    reject(new Error('Application not found'));
                } else {
                    // Get the updated application
                    db.get('SELECT * FROM applications WHERE id = ?', [id], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                }
            });
        });

        // Log status change
        await new Promise((resolve, reject) => {
            db.run(`
                INSERT INTO application_emails (application_id, email_type, content)
                VALUES (?, ?, ?)
            `, [id, 'status_updated', `Application status changed to: ${status}`], (err) => {
                if (err) reject(err);
                else resolve();
            });
        });

        res.json(result);
    } catch (error) {
        console.error('Error updating application:', error);
        if (error.message === 'Application not found') {
            res.status(404).json({ error: 'Application not found' });
        } else {
            res.status(500).json({ error: 'Internal server error' });
        }
    }
});

// DELETE /api/applications/:id - Delete application (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await new Promise((resolve, reject) => {
            db.run('DELETE FROM applications WHERE id = ?', [id], function(err) {
                if (err) reject(err);
                else if (this.changes === 0) {
                    reject(new Error('Application not found'));
                } else {
                    resolve({ message: 'Application deleted successfully' });
                }
            });
        });

        res.json(result);
    } catch (error) {
        console.error('Error deleting application:', error);
        if (error.message === 'Application not found') {
            res.status(404).json({ error: 'Application not found' });
        } else {
            res.status(500).json({ error: 'Internal server error' });
        }
    }
});

module.exports = router;
