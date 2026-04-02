import React, { useState, useEffect, useMemo } from 'react';
import { dependenciesApi, workItemsApi } from '../api/index.js';
import { StatusBadge } from '../components/WorkItemCard.jsx';
import ProcessFlow from '../components/ProcessFlow.jsx';
import {
  Plus, Trash2, X, AlertCircle, GitBranch,
  ArrowRight, Info, CheckCircle2
} from 'lucide-react';

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="fixed inset-0 bg-black bg-opacity-40" onClick={onClose} />
        <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md">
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

function CreateDependencyForm({ workItems, onSubmit, onClose, loading, error }) {
  const [form, setForm] = useState({
    predecessor_id: '',
    successor_id: '',
    type: 'full',
    threshold: 80,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.predecessor_id || !form.successor_id) return;
    onSubmit({
      predecessor_id: parseInt(form.predecessor_id),
      successor_id: parseInt(form.successor_id),
      type: form.type,
      threshold: form.type === 'full' ? 100 : parseInt(form.threshold),
    });
  };

  const selectedPredecessor = workItems.find(i => i.id === parseInt(form.predecessor_id));
  const selectedSuccessor = workItems.find(i => i.id === parseInt(form.successor_id));

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Predecessor (must complete first)
        </label>
        <select
          required
          value={form.predecessor_id}
          onChange={e => setForm(f => ({ ...f, predecessor_id: e.target.value }))}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        >
          <option value="">Select predecessor...</option>
          {workItems
            .filter(i => String(i.id) !== form.successor_id)
            .map(i => (
              <option key={i.id} value={i.id}>
                [{i.status === 'done' ? '✓' : i.status === 'blocked' ? '✗' : '→'}] {i.title} ({i.progress}%)
              </option>
            ))
          }
        </select>
        {selectedPredecessor && (
          <div className="mt-1 flex items-center gap-2">
            <StatusBadge status={selectedPredecessor.status} />
            <span className="text-xs text-slate-500">Progress: {selectedPredecessor.progress}%</span>
          </div>
        )}
      </div>

      {/* Visual arrow */}
      <div className="flex items-center justify-center">
        <div className="flex items-center gap-2 text-slate-400">
          <div className="h-px w-12 bg-slate-300" />
          <ArrowRight className="w-4 h-4" />
          <div className="h-px w-12 bg-slate-300" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Successor (depends on predecessor)
        </label>
        <select
          required
          value={form.successor_id}
          onChange={e => setForm(f => ({ ...f, successor_id: e.target.value }))}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        >
          <option value="">Select successor...</option>
          {workItems
            .filter(i => String(i.id) !== form.predecessor_id)
            .map(i => (
              <option key={i.id} value={i.id}>
                [{i.status === 'done' ? '✓' : i.status === 'blocked' ? '✗' : '→'}] {i.title} ({i.progress}%)
              </option>
            ))
          }
        </select>
        {selectedSuccessor && (
          <div className="mt-1 flex items-center gap-2">
            <StatusBadge status={selectedSuccessor.status} />
            <span className="text-xs text-slate-500">Progress: {selectedSuccessor.progress}%</span>
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Dependency Type</label>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setForm(f => ({ ...f, type: 'full' }))}
            className={`p-3 rounded-lg border-2 text-left transition-colors ${
              form.type === 'full'
                ? 'border-indigo-500 bg-indigo-50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <p className="text-sm font-semibold text-slate-800">Full</p>
            <p className="text-xs text-slate-500 mt-0.5">Must be 100% complete</p>
          </button>
          <button
            type="button"
            onClick={() => setForm(f => ({ ...f, type: 'partial' }))}
            className={`p-3 rounded-lg border-2 text-left transition-colors ${
              form.type === 'partial'
                ? 'border-amber-500 bg-amber-50'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <p className="text-sm font-semibold text-slate-800">Partial</p>
            <p className="text-xs text-slate-500 mt-0.5">Can start at a threshold</p>
          </button>
        </div>
      </div>

      {form.type === 'partial' && (
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Threshold: {form.threshold}%
          </label>
          <input
            type="range"
            min="10"
            max="99"
            value={form.threshold}
            onChange={e => setForm(f => ({ ...f, threshold: parseInt(e.target.value) }))}
            className="w-full accent-amber-500"
          />
          <div className="flex justify-between text-xs text-slate-400 mt-0.5">
            <span>10%</span>
            <span>99%</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 rounded px-2 py-1.5">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>
              Successor will unblock when predecessor reaches {form.threshold}%
            </span>
          </div>
        </div>
      )}

      {form.type === 'full' && (
        <div className="flex items-center gap-1.5 text-xs text-indigo-700 bg-indigo-50 rounded px-2 py-1.5">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>Successor will unblock only when predecessor is 100% complete</span>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || !form.predecessor_id || !form.successor_id}
          className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed text-white rounded-lg text-sm font-medium"
        >
          {loading ? 'Creating...' : 'Create Dependency'}
        </button>
      </div>
    </form>
  );
}

export default function Dependencies() {
  const [dependencies, setDependencies] = useState([]);
  const [workItems, setWorkItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [showFlow, setShowFlow] = useState(true);

  const fetchAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [deps, items] = await Promise.all([
        dependenciesApi.getAll(),
        workItemsApi.getAll(),
      ]);
      setDependencies(deps);
      setWorkItems(items);
    } catch (err) {
      setError('Failed to load dependencies.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleCreate = async (data) => {
    setFormLoading(true);
    setFormError('');
    try {
      await dependenciesApi.create(data);
      setShowCreate(false);
      fetchAll();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to create dependency.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await dependenciesApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete dependency.');
      setDeleteTarget(null);
    }
  };

  // Build chain visualization: find chains of dependencies
  const chains = useMemo(() => {
    // Simple chain: find items with no predecessors and trace forward
    const hasPredecessor = new Set(dependencies.map(d => d.successor_id));
    const roots = workItems.filter(i => !hasPredecessor.has(i.id) &&
      dependencies.some(d => d.predecessor_id === i.id)
    );

    const buildChain = (itemId, visited = new Set()) => {
      if (visited.has(itemId)) return [];
      visited.add(itemId);
      const item = workItems.find(i => i.id === itemId);
      if (!item) return [];
      const successorDeps = dependencies.filter(d => d.predecessor_id === itemId);
      return [
        item,
        ...successorDeps.flatMap(d => buildChain(d.successor_id, visited))
      ];
    };

    return roots.map(root => buildChain(root.id));
  }, [dependencies, workItems]);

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
          <h1 className="text-2xl font-bold text-slate-800">Dependencies</h1>
          <p className="text-slate-500 text-sm mt-1">{dependencies.length} total dependencies</p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setFormError(''); }}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Dependency
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-6">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Process Flow */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm mb-6">
        <div
          className="px-6 py-4 border-b border-slate-100 flex items-center gap-2 cursor-pointer"
          onClick={() => setShowFlow(!showFlow)}
        >
          <GitBranch className="w-5 h-5 text-indigo-500" />
          <h2 className="text-base font-semibold text-slate-800">Dependency Chain Visualization</h2>
          <button className="ml-auto text-xs text-indigo-600 hover:text-indigo-700">
            {showFlow ? 'Hide' : 'Show'}
          </button>
        </div>
        {showFlow && (
          <div className="p-4" style={{ height: 420 }}>
            <ProcessFlow workItems={workItems} dependencies={dependencies} />
          </div>
        )}
      </div>

      {/* Dependencies Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-800">All Dependencies</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Predecessor</th>
                <th className="text-center text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Type</th>
                <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Successor</th>
                <th className="text-center text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Threshold</th>
                <th className="text-center text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Met?</th>
                <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dependencies.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-slate-400 text-sm py-8">
                    No dependencies yet. Add one to get started.
                  </td>
                </tr>
              ) : (
                dependencies.map(dep => {
                  const threshold = dep.type === 'full' ? 100 : dep.threshold;
                  const met = dep.predecessor_progress >= threshold;
                  return (
                    <tr key={dep.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div>
                          <p className="text-sm font-medium text-slate-800">{dep.predecessor_title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <StatusBadge status={dep.predecessor_status} />
                            <span className="text-xs text-slate-400">{dep.predecessor_progress}%</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center">
                          <ArrowRight className={`w-4 h-4 mr-1 ${dep.type === 'full' ? 'text-indigo-500' : 'text-amber-500'}`} />
                          <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                            dep.type === 'full'
                              ? 'bg-indigo-100 text-indigo-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}>
                            {dep.type.charAt(0).toUpperCase() + dep.type.slice(1)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div>
                          <p className="text-sm font-medium text-slate-800">{dep.successor_title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <StatusBadge status={dep.successor_status} />
                            <span className="text-xs text-slate-400">{dep.successor_progress}%</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className="text-sm font-semibold text-slate-700">{threshold}%</span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {met ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto" />
                        ) : (
                          <div className="flex items-center justify-center">
                            <div className="w-5 h-5 rounded-full border-2 border-slate-300 flex items-center justify-center mx-auto">
                              <div className="w-2 h-2 rounded-full bg-slate-300" />
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => setDeleteTarget(dep)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dependency Chains */}
      {chains.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-800">Dependency Chains</h2>
            <p className="text-xs text-slate-400 mt-0.5">Tracing paths from root items to their dependents</p>
          </div>
          <div className="p-4 space-y-4">
            {chains.map((chain, idx) => (
              <div key={idx} className="flex items-center gap-2 flex-wrap">
                {chain.map((item, itemIdx) => (
                  <React.Fragment key={item.id}>
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm border ${
                      item.status === 'done'
                        ? 'bg-green-50 border-green-200 text-green-800'
                        : item.status === 'blocked'
                        ? 'bg-red-50 border-red-200 text-red-800'
                        : 'bg-blue-50 border-blue-200 text-blue-800'
                    }`}>
                      <span className="font-medium truncate max-w-[150px]">{item.title}</span>
                      <span className="text-xs opacity-70">{item.progress}%</span>
                    </div>
                    {itemIdx < chain.length - 1 && (
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <Modal title="Add Dependency" onClose={() => setShowCreate(false)}>
          <CreateDependencyForm
            workItems={workItems}
            onSubmit={handleCreate}
            onClose={() => setShowCreate(false)}
            loading={formLoading}
            error={formError}
          />
        </Modal>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <Modal title="Delete Dependency" onClose={() => setDeleteTarget(null)}>
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-600" />
            </div>
            <p className="text-slate-600 mb-2">
              Delete the dependency from{' '}
              <span className="font-semibold text-slate-800">"{deleteTarget.predecessor_title}"</span>
              {' '}to{' '}
              <span className="font-semibold text-slate-800">"{deleteTarget.successor_title}"</span>?
            </p>
            <p className="text-sm text-slate-400 mb-6">
              The successor item may change status after deletion.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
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
