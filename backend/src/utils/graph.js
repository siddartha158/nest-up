/**
 * Graph utilities for dependency management.
 */

/**
 * Detect if adding predecessor->successor would create a cycle.
 * DFS from successor through existing edges to see if it can reach predecessor.
 *
 * @param {Array} dependencies  - [{predecessor_id, successor_id}, ...]
 * @param {number} newPredId    - new dependency's predecessor
 * @param {number} newSuccId    - new dependency's successor
 * @returns {boolean}           - true if a cycle would be created
 */
function detectCycle(dependencies, newPredId, newSuccId) {
  if (newPredId === newSuccId) return true;

  // Build adjacency list: predecessor -> [successors]
  const adj = new Map();
  for (const dep of dependencies) {
    if (!adj.has(dep.predecessor_id)) adj.set(dep.predecessor_id, []);
    adj.get(dep.predecessor_id).push(dep.successor_id);
  }

  // DFS from newSuccId; if we can reach newPredId, adding this edge creates a cycle
  const visited = new Set();
  const stack = [newSuccId];
  while (stack.length > 0) {
    const cur = stack.pop();
    if (cur === newPredId) return true;
    if (visited.has(cur)) continue;
    visited.add(cur);
    for (const nb of (adj.get(cur) || [])) {
      if (!visited.has(nb)) stack.push(nb);
    }
  }
  return false;
}

/**
 * After a work item's progress updates, unblock any eligible successors.
 * Checks ALL predecessors of each successor before unblocking (all must be met).
 * Recurses for newly unblocked items.
 *
 * @param {object} db            - the db storage object (from db.js)
 * @param {number} updatedItemId - id of the just-updated work item
 */
function cascadeUnblock(db, updatedItemId) {
  const updatedItem = db.getById('work_items', updatedItemId);
  if (!updatedItem) return;

  // Find all dependencies where this item is the predecessor
  const outgoing = db.find('dependencies', d => d.predecessor_id === updatedItemId);

  for (const dep of outgoing) {
    const successor = db.getById('work_items', dep.successor_id);
    if (!successor || successor.status !== 'blocked') continue;

    // Check ALL predecessors of this successor
    const allPredDeps = db.find('dependencies', d => d.successor_id === dep.successor_id);

    const allMet = allPredDeps.every(predDep => {
      const predItem = db.getById('work_items', predDep.predecessor_id);
      if (!predItem) return false;
      const progress = predDep.predecessor_id === updatedItemId
        ? updatedItem.progress  // use freshly updated value
        : predItem.progress;
      return predDep.type === 'full'
        ? progress >= 100
        : progress >= predDep.threshold;
    });

    if (allMet) {
      db.update('work_items', dep.successor_id, { status: 'in-progress' });
      // Recurse in case this item unblocks further downstream tasks
      cascadeUnblock(db, dep.successor_id);
    }
  }
}

module.exports = { detectCycle, cascadeUnblock };
