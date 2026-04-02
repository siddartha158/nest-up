const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { authenticate, adminOnly } = require('../middleware/auth');

const router = express.Router();

function safeUser(u) {
  const { password_hash, ...rest } = u;
  return rest;
}

// GET /api/users
router.get('/', authenticate, (req, res) => {
  try {
    const users = db.getAll('users')
      .sort((a, b) => {
        if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
        return a.username.localeCompare(b.username);
      })
      .map(safeUser);
    res.json(users);
  } catch (err) {
    console.error('Get users error:', err);
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
});

// POST /api/users (adminOnly)
router.post('/', authenticate, adminOnly, (req, res) => {
  const { username, email, password, role = 'member', skills = [] } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required.' });
  }

  try {
    const existing = db.findOne('users', u => u.username === username || u.email === email);
    if (existing) {
      return res.status(409).json({ error: 'Username or email already exists.' });
    }

    const newUser = db.insert('users', {
      username,
      email,
      password_hash: bcrypt.hashSync(password, 10),
      role,
      skills: Array.isArray(skills) ? skills : [],
    });

    res.status(201).json(safeUser(newUser));
  } catch (err) {
    console.error('Create user error:', err);
    res.status(500).json({ error: 'Failed to create user.' });
  }
});

// PUT /api/users/:id (adminOnly)
router.put('/:id', authenticate, adminOnly, (req, res) => {
  const { id } = req.params;
  const { email, role, skills, password } = req.body;

  try {
    const user = db.getById('users', id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const updates = {};
    if (email    !== undefined) updates.email    = email;
    if (role     !== undefined) updates.role     = role;
    if (skills   !== undefined) updates.skills   = Array.isArray(skills) ? skills : [];
    if (password)               updates.password_hash = bcrypt.hashSync(password, 10);

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No fields to update.' });
    }

    const updated = db.update('users', id, updates);
    res.json(safeUser(updated));
  } catch (err) {
    console.error('Update user error:', err);
    res.status(500).json({ error: 'Failed to update user.' });
  }
});

// DELETE /api/users/:id (adminOnly)
router.delete('/:id', authenticate, adminOnly, (req, res) => {
  const { id } = req.params;

  try {
    const user = db.getById('users', id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    if (user.role === 'admin') {
      const adminCount = db.count('users', u => u.role === 'admin');
      if (adminCount <= 1) {
        return res.status(400).json({ error: 'Cannot delete the only admin user.' });
      }
    }

    // Unassign work items
    db.updateMany('work_items', wi => wi.assigned_to === parseInt(id), { assigned_to: null });

    db.delete('users', id);
    res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
});

module.exports = router;
