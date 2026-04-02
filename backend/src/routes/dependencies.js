const express = require('express');
const { db } = require('../db');
const { authenticate, adminOnly } = require('../middleware/auth');
const { detectCycle } = require('../utils/graph');

const router = express.Router();

function enrichDep(dep) {
  const pred = db.getById('work_items', dep.predecessor_id);
  const succ = db.getById('work_items', dep.successor_id);
  return {
    ...dep,
    predecessor_title:    pred?.title,
    predecessor_status:   pred?.status,
    predecessor_progress: pred?.progress,
    successor_title:      succ?.title,
    successor_status:     succ?.status,
    successor_progress:   succ?.progress,
  };
}

// GET /api/dependencies
router.get('/', authenticate, (req, res) => {
  try {
    const deps = db.getAll('dependencies')
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map(enrichDep);
    res.json(deps);
  } catch (err) {
    console.error('Get dependencies error:', err);
    res.status(500).json({ error: 'Failed to fetch dependencies.' });
  }
});

// POST /api/dependencies (adminOnly)
router.post('/', authenticate, adminOnly, (req, res) => {
  let { predecessor_id, successor_id, type = 'full', threshold = 100 } = req.body;

  predecessor_id = parseInt(predecessor_id);
  successor_id   = parseInt(successor_id);
  threshold      = parseInt(threshold);

  if (!predecessor_id || !successor_id) {
    return res.status(400).json({ error: 'predecessor_id and successor_id are required.' });
  }
  if (predecessor_id === successor_id) {
    return res.status(400).json({ error: 'A work item cannot depend on itself.' });
  }
  if (type === 'full') threshold = 100;
  if (threshold < 0 || threshold > 100) {
    return res.status(400).json({ error: 'Threshold must be between 0 and 100.' });
  }

  try {
    const predecessor = db.getById('work_items', predecessor_id);
    if (!predecessor) return res.status(404).json({ error: `Predecessor work item (id: ${predecessor_id}) not found.` });

    const successor = db.getById('work_items', successor_id);
    if (!successor) return res.status(404).json({ error: `Successor work item (id: ${successor_id}) not found.` });

    const duplicate = db.findOne('dependencies',
      d => d.predecessor_id === predecessor_id && d.successor_id === successor_id
    );
    if (duplicate) return res.status(409).json({ error: 'This dependency already exists.' });

    const allDeps = db.getAll('dependencies');
    if (detectCycle(allDeps, predecessor_id, successor_id)) {
      return res.status(400).json({
        error: `Circular dependency detected: "${successor.title}" already leads back to "${predecessor.title}".`,
      });
    }

    const newDep = db.insert('dependencies', { predecessor_id, successor_id, type, threshold });

    // If predecessor hasn't met threshold yet, block the successor
    const meetsThreshold = type === 'full'
      ? predecessor.progress >= 100
      : predecessor.progress >= threshold;

    if (!meetsThreshold && successor.status === 'in-progress') {
      db.update('work_items', successor_id, { status: 'blocked' });
    }

    res.status(201).json(enrichDep(newDep));
  } catch (err) {
    console.error('Create dependency error:', err);
    res.status(500).json({ error: 'Failed to create dependency.' });
  }
});

// DELETE /api/dependencies/:id (adminOnly)
router.delete('/:id', authenticate, adminOnly, (req, res) => {
  const { id } = req.params;

  try {
    const dep = db.getById('dependencies', id);
    if (!dep) return res.status(404).json({ error: 'Dependency not found.' });

    db.delete('dependencies', id);
    res.json({ message: 'Dependency deleted successfully.' });
  } catch (err) {
    console.error('Delete dependency error:', err);
    res.status(500).json({ error: 'Failed to delete dependency.' });
  }
});

module.exports = router;
