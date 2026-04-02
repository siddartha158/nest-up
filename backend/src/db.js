/**
 * JSON file-based storage layer.
 * Data is persisted in backend/data/{collection}.json files.
 */

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, '..', 'data');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function filePath(collection) {
  return path.join(DATA_DIR, `${collection}.json`);
}

function readCollection(collection) {
  const fp = filePath(collection);
  if (!fs.existsSync(fp)) return [];
  try {
    return JSON.parse(fs.readFileSync(fp, 'utf8'));
  } catch {
    return [];
  }
}

function writeCollection(collection, data) {
  fs.writeFileSync(filePath(collection), JSON.stringify(data, null, 2), 'utf8');
}

function nextId(collection) {
  const data = readCollection(collection);
  if (data.length === 0) return 1;
  return Math.max(...data.map(d => d.id)) + 1;
}

const db = {
  /** Return all records in a collection. */
  getAll(collection) {
    return readCollection(collection);
  },

  /** Find a record by its numeric id. Returns null if not found. */
  getById(collection, id) {
    return readCollection(collection).find(r => r.id === parseInt(id)) || null;
  },

  /** Filter records with a predicate. */
  find(collection, predicate) {
    return readCollection(collection).filter(predicate);
  },

  /** Find the first record matching a predicate. Returns null if not found. */
  findOne(collection, predicate) {
    return readCollection(collection).find(predicate) || null;
  },

  /** Insert a new record. Assigns id, created_at, updated_at automatically. */
  insert(collection, data) {
    const records = readCollection(collection);
    const now = new Date().toISOString();
    const newRecord = {
      id: nextId(collection),
      ...data,
      created_at: now,
      updated_at: now,
    };
    records.push(newRecord);
    writeCollection(collection, records);
    return newRecord;
  },

  /** Update a record by id. Merges updates and refreshes updated_at. Returns updated record or null. */
  update(collection, id, updates) {
    const records = readCollection(collection);
    const idx = records.findIndex(r => r.id === parseInt(id));
    if (idx === -1) return null;
    records[idx] = { ...records[idx], ...updates, updated_at: new Date().toISOString() };
    writeCollection(collection, records);
    return records[idx];
  },

  /** Update all records matching a predicate. */
  updateMany(collection, predicate, updates) {
    const records = readCollection(collection);
    const now = new Date().toISOString();
    records.forEach((r, idx) => {
      if (predicate(r)) {
        records[idx] = { ...r, ...updates, updated_at: now };
      }
    });
    writeCollection(collection, records);
  },

  /** Delete a record by id. Returns true if deleted. */
  delete(collection, id) {
    const records = readCollection(collection);
    const idx = records.findIndex(r => r.id === parseInt(id));
    if (idx === -1) return false;
    records.splice(idx, 1);
    writeCollection(collection, records);
    return true;
  },

  /** Delete all records matching a predicate. */
  deleteMany(collection, predicate) {
    const records = readCollection(collection);
    writeCollection(collection, records.filter(r => !predicate(r)));
  },

  /** Count records, optionally filtered by predicate. */
  count(collection, predicate) {
    const records = readCollection(collection);
    return predicate ? records.filter(predicate).length : records.length;
  },
};

// ---------------------------------------------------------------------------
// Seed initial data if collections are empty
// ---------------------------------------------------------------------------
function initializeDb() {
  const users = readCollection('users');

  if (users.length === 0) {
    const adminHash = bcrypt.hashSync('admin123', 10);
    const aliceHash = bcrypt.hashSync('alice123', 10);
    const bobHash   = bcrypt.hashSync('bob123',   10);

    const now = new Date().toISOString();

    const seedUsers = [
      { id: 1, username: 'admin', email: 'admin@nestup.com', password_hash: adminHash, role: 'admin',  skills: [],                    created_at: now, updated_at: now },
      { id: 2, username: 'alice', email: 'alice@nestup.com', password_hash: aliceHash, role: 'member', skills: ['React', 'Node'],      created_at: now, updated_at: now },
      { id: 3, username: 'bob',   email: 'bob@nestup.com',   password_hash: bobHash,   role: 'member', skills: ['Python', 'SQL'],      created_at: now, updated_at: now },
    ];
    writeCollection('users', seedUsers);

    const seedItems = [
      {
        id: 1, title: 'Design Database Schema',
        description: 'Create the relational database schema for the application',
        priority: 'high', status: 'done', progress: 100,
        required_skills: ['SQL'], assigned_to: 3, created_by: 1,
        created_at: now, updated_at: now,
      },
      {
        id: 2, title: 'Develop REST API',
        description: 'Build the backend REST API endpoints using Node.js and Express',
        priority: 'high', status: 'in-progress', progress: 60,
        required_skills: ['Node'], assigned_to: 2, created_by: 1,
        created_at: now, updated_at: now,
      },
      {
        id: 3, title: 'Build React Frontend',
        description: 'Develop the React-based user interface',
        priority: 'medium', status: 'blocked', progress: 0,
        required_skills: ['React'], assigned_to: 2, created_by: 1,
        created_at: now, updated_at: now,
      },
      {
        id: 4, title: 'Integration Testing',
        description: 'Perform end-to-end integration testing',
        priority: 'medium', status: 'blocked', progress: 0,
        required_skills: ['React', 'Node'], assigned_to: 3, created_by: 1,
        created_at: now, updated_at: now,
      },
      {
        id: 5, title: 'Write Documentation',
        description: 'Write technical and user documentation',
        priority: 'low', status: 'in-progress', progress: 20,
        required_skills: [], assigned_to: 3, created_by: 1,
        created_at: now, updated_at: now,
      },
    ];
    writeCollection('work_items', seedItems);

    const seedDeps = [
      // DB schema (done 100%) -> API: full dependency — already met, so API is in-progress
      { id: 1, predecessor_id: 1, successor_id: 2, type: 'full',    threshold: 100, created_at: now, updated_at: now },
      // API 80% -> Frontend: partial — not yet met (60 < 80), so frontend is blocked
      { id: 2, predecessor_id: 2, successor_id: 3, type: 'partial', threshold: 80,  created_at: now, updated_at: now },
      // Frontend 100% -> Testing: full — frontend is blocked so testing is blocked
      { id: 3, predecessor_id: 3, successor_id: 4, type: 'full',    threshold: 100, created_at: now, updated_at: now },
    ];
    writeCollection('dependencies', seedDeps);

    console.log('Data seeded with sample users, work items, and dependencies.');
  }

  console.log('JSON data store ready at:', DATA_DIR);
}

module.exports = { db, initializeDb };
