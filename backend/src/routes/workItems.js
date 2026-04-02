const express = require('express');
const { db } = require('../db');
const { authenticate, adminOnly } = require('../middleware/auth');
const { cascadeUnblock } = require('../utils/graph');

const router = express.Router();

/** Attach assignee/creator info and dep counts to a work item. */
function enrichItem(item) {
  if (!item) return null;
  const assignee = item.assigned_to ? db.getById('users', item.assigned_to) : null;
  const creator  = item.created_by  ? db.getById('users', item.created_by)  : null;
  return {
    ...item,
    assignee_username: assignee ? assignee.username : null,
    assignee_email:    assignee ? assignee.email    : null,
    assignee_skills:   assignee ? assignee.skills   : [],
    creator_username:  creator  ? creator.username  : null,
    predecessor_count: db.count('dependencies', d => d.successor_id   === item.id),
    successor_count:   db.count('dependencies', d => d.predecessor_id === item.id),
  };
}

// GET /api/work-items
router.get('/', authenticate, (req, res) => {
  try {
    const items = db.getAll('work_items')
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(enrichItem);
    res.json(items);
  } catch (err) {
    console.error('Get work items error:', err);
    res.status(500).json({ error: 'Failed to fetch work items.' });
  }
});

// GET /api/work-items/member/:userId
router.get('/member/:userId', authenticate, (req, res) => {
  const { userId } = req.params;

  if (req.user.role !== 'admin' && req.user.id !== parseInt(userId)) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  try {
    const items = db.find('work_items', wi => wi.assigned_to === parseInt(userId))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(enrichItem);
    res.json(items);
  } catch (err) {
    console.error('Get member work items error:', err);
    res.status(500).json({ error: 'Failed to fetch work items.' });
  }
});

// GET /api/work-items/:id
router.get('/:id', authenticate, (req, res) => {
  const { id } = req.params;

  try {
    const item = db.getById('work_items', id);
    if (!item) return res.status(404).json({ error: 'Work item not found.' });

    // Predecessors: dependencies where this item is the successor
    const predecessors = db.find('dependencies', d => d.successor_id === parseInt(id))
      .map(dep => {
        const pred = db.getById('work_items', dep.predecessor_id);
        return { ...dep, title: pred?.title, status: pred?.status, progress: pred?.progress };
      });

    // Successors: dependencies where this item is the predecessor
    const successors = db.find('dependencies', d => d.predecessor_id === parseInt(id))
      .map(dep => {
        const succ = db.getById('work_items', dep.successor_id);
        return { ...dep, title: succ?.title, status: succ?.status, progress: succ?.progress };
      });

    res.json({ ...enrichItem(item), predecessors, successors });
  } catch (err) {
    console.error('Get work item error:', err);
    res.status(500).json({ error: 'Failed to fetch work item.' });
  }
});

// POST /api/work-items (adminOnly)
router.post('/', authenticate, adminOnly, (req, res) => {
  const {
    title,
    description = '',
    priority = 'medium',
    required_skills = [],
    assigned_to = null,
  } = req.body;

  if (!title) return res.status(400).json({ error: 'Title is required.' });

  try {
    const newItem = db.insert('work_items', {
      title,
      description,
      priority,
      status: 'in-progress',
      progress: 0,
      required_skills: Array.isArray(required_skills) ? required_skills : [],
      assigned_to: assigned_to ? parseInt(assigned_to) : null,
      created_by: req.user.id,
    });

    res.status(201).json(enrichItem(newItem));
  } catch (err) {
    console.error('Create work item error:', err);
    res.status(500).json({ error: 'Failed to create work item.' });
  }
});

// PUT /api/work-items/:id
router.put('/:id', authenticate, (req, res) => {
  const { id } = req.params;

  try {
    const item = db.getById('work_items', id);
    if (!item) return res.status(404).json({ error: 'Work item not found.' });

    const isAdmin    = req.user.role === 'admin';
    const isAssignee = item.assigned_to === req.user.id;

    if (!isAdmin && !isAssignee) {
      return res.status(403).json({ error: 'You can only update work items assigned to you.' });
    }

    const updates = {};

    if (isAdmin) {
      const { title, description, priority, status, progress, required_skills, assigned_to } = req.body;
      if (title           !== undefined) updates.title           = title;
      if (description     !== undefined) updates.description     = description;
      if (priority        !== undefined) updates.priority        = priority;
      if (status          !== undefined) updates.status          = status;
      if (progress        !== undefined) updates.progress        = Math.min(100, Math.max(0, parseInt(progress) || 0));
      if (required_skills !== undefined) updates.required_skills = Array.isArray(required_skills) ? required_skills : [];
      if (assigned_to     !== undefined) updates.assigned_to     = assigned_to ? parseInt(assigned_to) : null;
    } else {
      const { progress, status } = req.body;
      if (progress !== undefined) updates.progress = Math.min(100, Math.max(0, parseInt(progress) || 0));
      if (status   !== undefined) updates.status   = status;
    }

    // Keep status/progress in sync
    if (updates.status === 'done')  updates.progress = 100;
    if (updates.progress === 100 && updates.status === undefined) updates.status = 'done';

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'No fields to update.' });
    }

    const updated = db.update('work_items', id, updates);

    // Cascade unblock downstream items
    cascadeUnblock(db, parseInt(id));

    res.json(enrichItem(updated));
  } catch (err) {
    console.error('Update work item error:', err);
    res.status(500).json({ error: 'Failed to update work item.' });
  }
});

// DELETE /api/work-items/:id (adminOnly)
router.delete('/:id', authenticate, adminOnly, (req, res) => {
  const { id } = req.params;

  try {
    const item = db.getById('work_items', id);
    if (!item) return res.status(404).json({ error: 'Work item not found.' });

    // Remove all related dependencies
    db.deleteMany('dependencies', d =>
      d.predecessor_id === parseInt(id) || d.successor_id === parseInt(id)
    );

    db.delete('work_items', id);
    res.json({ message: 'Work item deleted successfully.' });
  } catch (err) {
    console.error('Delete work item error:', err);
    res.status(500).json({ error: 'Failed to delete work item.' });
  }
});

module.exports = router;
