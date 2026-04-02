import React, { useState, useEffect, useMemo } from 'react';
import { workItemsApi, usersApi, dependenciesApi } from '../api/index.js';
import { StatusBadge, PriorityBadge } from '../components/WorkItemCard.jsx';
import {
  Plus, Pencil, Trash2, X, Search, Filter,
  AlertCircle, CheckCircle2, ChevronDown, User, GitBranch
} from 'lucide-react';

const PRIORITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['blocked', 'in-progress', 'done'];
const SKILLS_OPTIONS = ['React', 'Node', 'Python', 'SQL', 'DevOps', 'Design', 'Testing', 'Documentation'];

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="fixed inset-0 bg-black bg-opacity-40" onClick={onClose} />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="px-6 py-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

function WorkItemForm({ item, users, onSubmit, onClose, loading, error }) {
  const [form, setForm] = useState({
    title: item?.title || '',
    description: item?.description || '',
    priority: item?.priority || 'medium',
    status: item?.status || 'in-progress',
    progress: item?.progress ?? 0,
    required_skills: item?.required_skills || [],
    assigned_to: item?.assigned_to || '',
  });

  const handleSkillToggle = (skill) => {
    setForm(f => ({
      ...f,
      required_skills: f.required_skills.includes(skill)
        ? f.required_skills.filter(s => s !== skill)
        : [...f.required_skills, skill],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      progress: parseInt(form.progress) || 0,
      assigned_to: form.assigned_to ? parseInt(form.assigned_to) : null,
    });
  };

  const members = users.filter(u => u.role === 'member');

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
        <input
          type="text"
          required
          value={form.title}
          onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Work item title"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
        <textarea
          value={form.description}
          onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          rows={3}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          placeholder="Optional description"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Priority</label>
          <select
            value={form.priority}
            onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            {PRIORITIES.map(p => (
              <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Status</label>
          <select
            value={form.status}
            onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            {STATUSES.map(s => (
              <option key={s} value={s}>{s === 'in-progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>

      {item && (
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Progress: {form.progress}%
          </label>
          <input
            type="range"
            min="0"
            max="100"
            value={form.progress}
            onChange={e => setForm(f => ({ ...f, progress: e.target.value }))}
            className="w-full accent-indigo-600"
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Assign to</label>
        <select
          value={form.assigned_to}
          onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        >
          <option value="">Unassigned</option>
          {members.map(u => (
            <option key={u.id} value={u.id}>{u.username}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Required Skills</label>
        <div className="flex flex-wrap gap-2">
          {SKILLS_OPTIONS.map(skill => (
            <button
              key={skill}
              type="button"
              onClick={() => handleSkillToggle(skill)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                form.required_skills.includes(skill)
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-600 border-slate-300 hover:border-indigo-400'
              }`}
            >
              {skill}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg text-sm font-medium transition-colors"
        >
          {loading ? 'Saving...' : item ? 'Update Item' : 'Create Item'}
        </button>
      </div>
    </form>
  );
}

export default function WorkItems() {
  const [items, setItems] = useState([]);
  const [users, setUsers] = useState([]);
  const [dependencies, setDependencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state
  const [showCreate, setShowCreate] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterAssignee, setFilterAssignee] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [itemsData, usersData, depsData] = await Promise.all([
        workItemsApi.getAll(),
        usersApi.getAll(),
        dependenciesApi.getAll(),
      ]);
      setItems(itemsData);
      setUsers(usersData);
      setDependencies(depsData);
    } catch (err) {
      setError('Failed to load work items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  // Dep counts
  const depCounts = useMemo(() => {
    const counts = {};
    dependencies.forEach(d => {
      counts[d.successor_id] = (counts[d.successor_id] || 0) + 1;  // predecessors
      counts[`s_${d.predecessor_id}`] = (counts[`s_${d.predecessor_id}`] || 0) + 1; // successors
    });
    return counts;
  }, [dependencies]);

  // Filtered items
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (search && !item.title.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterStatus && item.status !== filterStatus) return false;
      if (filterPriority && item.priority !== filterPriority) return false;
      if (filterAssignee && String(item.assigned_to) !== filterAssignee) return false;
      return true;
    });
  }, [items, search, filterStatus, filterPriority, filterAssignee]);

  const handleCreate = async (data) => {
    setFormLoading(true);
    setFormError('');
    try {
      await workItemsApi.create(data);
      setShowCreate(false);
      fetchAll();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to create work item.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = async (data) => {
    setFormLoading(true);
    setFormError('');
    try {
      await workItemsApi.update(editItem.id, data);
      setEditItem(null);
      fetchAll();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to update work item.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await workItemsApi.remove(deleteItem.id);
      setDeleteItem(null);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete work item.');
    }
  };

  const members = users.filter(u => u.role === 'member');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Work Items</h1>
          <p className="text-slate-500 text-sm mt-1">{items.length} total items</p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setFormError(''); }}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Work Item
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 mb-6">
        <div className="flex flex-wrap gap-3">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search work items..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-slate-600 min-w-[130px]"
          >
            <option value="">All Statuses</option>
            {STATUSES.map(s => (
              <option key={s} value={s}>{s === 'in-progress' ? 'In Progress' : s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
          <select
            value={filterPriority}
            onChange={e => setFilterPriority(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-slate-600 min-w-[130px]"
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map(p => (
              <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>
            ))}
          </select>
          <select
            value={filterAssignee}
            onChange={e => setFilterAssignee(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white text-slate-600 min-w-[130px]"
          >
            <option value="">All Members</option>
            {members.map(u => (
              <option key={u.id} value={String(u.id)}>{u.username}</option>
            ))}
          </select>
          {(search || filterStatus || filterPriority || filterAssignee) && (
            <button
              onClick={() => { setSearch(''); setFilterStatus(''); setFilterPriority(''); setFilterAssignee(''); }}
              className="flex items-center gap-1 px-3 py-2 text-sm text-slate-500 hover:text-slate-700"
            >
              <X className="w-4 h-4" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Title</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Priority</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Status</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Progress</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Assignee</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Skills</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Deps</th>
                <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-slate-400 text-sm py-8">
                    No work items found.
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4">
                      <div>
                        <p className="text-sm font-medium text-slate-800">{item.title}</p>
                        {item.description && (
                          <p className="text-xs text-slate-400 truncate max-w-[200px]">{item.description}</p>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <PriorityBadge priority={item.priority} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-3 px-4 min-w-[100px]">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-200 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full ${item.status === 'done' ? 'bg-green-500' : item.status === 'blocked' ? 'bg-red-400' : 'bg-blue-500'}`}
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500 w-8 text-right">{item.progress}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 text-sm text-slate-600">
                        {item.assignee_username ? (
                          <>
                            <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                              {item.assignee_username[0].toUpperCase()}
                            </div>
                            {item.assignee_username}
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {(Array.isArray(item.required_skills) ? item.required_skills : []).map(s => (
                          <span key={s} className="px-1.5 py-0.5 text-xs bg-indigo-50 text-indigo-700 rounded border border-indigo-100">
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <GitBranch className="w-3.5 h-3.5" />
                        <span>{(item.predecessor_count || 0)} / {(item.successor_count || 0)}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => { setEditItem(item); setFormError(''); }}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteItem(item)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      {showCreate && (
        <Modal title="Create Work Item" onClose={() => setShowCreate(false)}>
          <WorkItemForm
            users={users}
            onSubmit={handleCreate}
            onClose={() => setShowCreate(false)}
            loading={formLoading}
            error={formError}
          />
        </Modal>
      )}

      {/* Edit Modal */}
      {editItem && (
        <Modal title="Edit Work Item" onClose={() => setEditItem(null)}>
          <WorkItemForm
            item={editItem}
            users={users}
            onSubmit={handleEdit}
            onClose={() => setEditItem(null)}
            loading={formLoading}
            error={formError}
          />
        </Modal>
      )}

      {/* Delete Confirmation */}
      {deleteItem && (
        <Modal title="Delete Work Item" onClose={() => setDeleteItem(null)}>
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-600" />
            </div>
            <p className="text-slate-600 mb-2">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-slate-800">"{deleteItem.title}"</span>?
            </p>
            <p className="text-sm text-slate-400 mb-6">
              This will also delete all associated dependencies.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteItem(null)}
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium"
              >
                Delete
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
