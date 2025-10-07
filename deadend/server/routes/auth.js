const express = require('express');
const router = express.Router();
const db = require('../db');
const Auth = require('../auth');

// POST /api/auth/signup - User registration
router.post('/signup', async (req, res) => {
    try {
        const { email, password, full_name, phone } = req.body;

        // Validate required fields
        if (!email || !password || !full_name) {
            return res.status(400).json({ error: 'Email, password, and full name are required' });
        }

        // Check if user already exists
        const existingUser = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (existingUser) {
            return res.status(400).json({ error: 'User with this email already exists' });
        }

        // Hash password
        const passwordHash = await Auth.hashPassword(password);

        // Generate unique user ID
        const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Create user
        const result = await new Promise((resolve, reject) => {
            db.run(`
                INSERT INTO users (id, email, password_hash, full_name, phone)
                VALUES (?, ?, ?, ?, ?)
            `, [userId, email, passwordHash, full_name, phone], function(err) {
                if (err) reject(err);
                else {
                    // Get the inserted user
                    db.get('SELECT id, email, full_name, phone, role, created_at FROM users WHERE id = ?', [userId], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                }
            });
        });

        const user = result;

        // Generate JWT token
        const token = Auth.generateToken({ id: user.id, email: user.email });

        res.status(201).json({
            message: 'User created successfully',
            token,
            user: {
                id: user.id,
                email: user.email,
                full_name: user.full_name,
                phone: user.phone,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/auth/login - User login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate required fields
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        // Get user by email
        const user = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM users WHERE email = ?', [email], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Verify password
        const isValidPassword = await Auth.verifyPassword(password, user.password_hash);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate JWT token
        const token = Auth.generateToken({ id: user.id, email: user.email });

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                email: user.email,
                full_name: user.full_name,
                phone: user.phone,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/auth/business-signup - Business account registration
router.post('/business-signup', async (req, res) => {
    try {
        const { company, user } = req.body;

        // Validate required fields
        if (!company || !company.name || !company.city) {
            return res.status(400).json({ error: 'Company name and city are required' });
        }
        if (!user || !user.email || !user.password || !user.full_name) {
            return res.status(400).json({ error: 'User email, password, and full name are required' });
        }

        // Check if user already exists
        const existingUser = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM users WHERE email = ?', [user.email], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (existingUser) {
            return res.status(400).json({ error: 'User with this email already exists' });
        }

        // Generate unique company ID
        const companyId = `company-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Create company
        await new Promise((resolve, reject) => {
            db.run(`
                INSERT INTO companies (id, name, city, website)
                VALUES (?, ?, ?, ?)
            `, [companyId, company.name, company.city, company.website], function(err) {
                if (err) reject(err);
                else resolve();
            });
        });

        // Hash password
        const passwordHash = await Auth.hashPassword(user.password);

        // Generate unique user ID
        const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Create business user linked to company
        const result = await new Promise((resolve, reject) => {
            db.run(`
                INSERT INTO users (id, email, password_hash, full_name, phone, role, company_id)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `, [userId, user.email, passwordHash, user.full_name, user.phone, 'business', companyId], function(err) {
                if (err) reject(err);
                else {
                    // Get the inserted user
                    db.get('SELECT id, email, full_name, phone, role, company_id, created_at FROM users WHERE id = ?', [userId], (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                }
            });
        });

        const businessUser = result;

        // Generate JWT token
        const token = Auth.generateToken({ id: businessUser.id, email: businessUser.email });

        res.status(201).json({
            message: 'Business account created successfully',
            token,
            user: {
                id: businessUser.id,
                email: businessUser.email,
                full_name: businessUser.full_name,
                phone: businessUser.phone,
                role: businessUser.role,
                company_id: businessUser.company_id
            }
        });
    } catch (error) {
        console.error('Business signup error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
