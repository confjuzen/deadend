const express = require('express');
const router = express.Router();
const db = require('../db');
const Auth = require('../auth');
const { requireAuth, requireAdmin } = require('../middleware');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

// Setup Multer storage for CV uploads
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const safeBase = path.basename(file.originalname, ext).replace(/[^a-z0-9-_]+/gi, '_').slice(0, 40);
        const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, `cv-${req.user?.id || 'anon'}-${safeBase}-${unique}${ext}`);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        const allowed = ['.pdf', '.doc', '.docx'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (!allowed.includes(ext)) {
            return cb(new Error('Only PDF, DOC, DOCX files are allowed'));
        }
        cb(null, true);
    }
});

// GET /api/users/profile - Get current user profile
router.get('/profile', requireAuth, async (req, res) => {
    try {
        res.json(req.user);
    } catch (error) {
        console.error('Error fetching user profile:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/users/cv - Upload user CV
router.post('/cv', requireAuth, upload.single('cv'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        const publicPath = `/uploads/${req.file.filename}`;
        await new Promise((resolve, reject) => {
            db.run('UPDATE users SET cv_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [publicPath, req.user.id], function(err) {
                if (err) reject(err);
                else resolve();
            });
        });
        res.status(200).json({ cv_url: publicPath });
    } catch (error) {
        console.error('Error uploading CV:', error);
        res.status(500).json({ error: error.message || 'Internal server error' });
    }
});

// GET /api/users - Get all users (admin only)
router.get('/', requireAdmin, async (req, res) => {
    try {
        const result = await new Promise((resolve, reject) => {
            db.all('SELECT id, email, full_name, phone, role, created_at FROM users ORDER BY created_at DESC', (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        res.json(result);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/users - Create new user (admin only)
router.post('/', requireAdmin, async (req, res) => {
    try {
        const { email, password, full_name, phone, role } = req.body;

        const existingUser = await Auth.getUserByEmail(email);
        if (existingUser) {
            return res.status(400).json({ error: 'User with this email already exists' });
        }

        const passwordHash = await Auth.hashPassword(password);

        const result = await new Promise((resolve, reject) => {
            db.run(`
                INSERT INTO users (email, password_hash, full_name, phone, role)
                VALUES (?, ?, ?, ?, ?)
            `, [email, passwordHash, full_name, phone, role || 'user'], function(err) {
                if (err) reject(err);
                else {
                    // Get the inserted user
                    db.get('SELECT id, email, full_name, phone, role, created_at FROM users WHERE id = ?', [this.lastID], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                }
            });
        });

        res.status(201).json(result);
    } catch (error) {
        console.error('Error creating user:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /api/users/:id - Update user (admin only)
router.put('/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { email, full_name, phone, role } = req.body;

        const result = await new Promise((resolve, reject) => {
            db.run(`
                UPDATE users
                SET email = ?, full_name = ?, phone = ?, role = ?
                WHERE id = ?
            `, [email, full_name, phone, role, id], function(err) {
                if (err) reject(err);
                else if (this.changes === 0) {
                    reject(new Error('User not found'));
                } else {
                    // Get the updated user
                    db.get('SELECT id, email, full_name, phone, role, created_at FROM users WHERE id = ?', [id], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                }
            });
        });

        res.json(result);
    } catch (error) {
        console.error('Error updating user:', error);
        if (error.message === 'User not found') {
            res.status(404).json({ error: 'User not found' });
        } else {
            res.status(500).json({ error: 'Internal server error' });
        }
    }
});

// DELETE /api/users/:id - Delete user (admin only)
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await new Promise((resolve, reject) => {
            db.run('DELETE FROM users WHERE id = ?', [id], function(err) {
                if (err) reject(err);
                else if (this.changes === 0) {
                    reject(new Error('User not found'));
                } else {
                    resolve({ message: 'User deleted successfully' });
                }
            });
        });

        res.json(result);
    } catch (error) {
        console.error('Error deleting user:', error);
        if (error.message === 'User not found') {
            res.status(404).json({ error: 'User not found' });
        } else {
            res.status(500).json({ error: 'Internal server error' });
        }
    }
});

module.exports = router;
