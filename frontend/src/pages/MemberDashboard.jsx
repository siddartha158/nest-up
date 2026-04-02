import React, { useState, useEffect, useMemo } from 'react';
import { workItemsApi, dependenciesApi } from '../api/index.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { StatusBadge, PriorityBadge, ProgressBar } from '../components/WorkItemCard.jsx';
import {
  ListChecks, AlertCircle, Play, CheckCircle2,
  GitBranch, RefreshCw, Save, ChevronDown
} from 'lucide-react';

function StatCard({ icon: Icon, label, value, color }) {
  const colorMap = {
    slate: 'bg-slate-100 text-slate-600',
    red: 'bg-red-100 text-red-600',
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
  };
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
      <div className={`p-3 rounded-xl ${colorMap[color] || colorMap.slate}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}

function UpdateItemForm({ item, onUpdated }) {
  const [progress, setProgress] = useState(item.progress);
  const [status, setStatus] = useState(item.status);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // Sync when item changes
  useEffect(() => {
    setProgress(item.progress);
    setStatus(item.status);
  }, [item.progress, item.status]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess(false);
    try {
      await workItemsApi.update(item.id, { progress, status });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
      onUpdated();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update.');
    } finally {
      setSaving(false);
    }
  };

  const handleProgressChange = (val) => {
    const p = parseInt(val);
    setProgress(p);
    if (p === 100) setStatus('done');
    else if (p > 0 && status === 'done') setStatus('in-progress');
  };

  return (
    <div className="mt-3 pt-3 border-t border-slate-100 space-y-3">
      {/* Progress slider */}
      <div>
        <div className="flex justify-between text-xs text-slate-500 mb-1">
          <span>Progress</span>
          <span className="font-semibold text-slate-700">{progress}%</span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={progress}
          onChange={e => handleProgressChange(e.target.value)}
          disabled={item.status === 'blocked'}
          className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
        />
        {item.status === 'blocked' && (
          <p className="text-xs text-red-500 mt-1">Cannot update progress while blocked.</p>
        )}
      </div>

      {/* Status select */}
      <div>
        <label className="text-xs text-slate-500 block mb-1">Status</label>
        <select
          value={status}
          onChange={e => setStatus(e.target.value)}
          className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        >
          <option value="blocked">Blocked</option>
          <option value="in-progress">In Progress</option>
          <option value="done">Done</option>
        </select>
      </div>

      {/* Error */}
      {error && (
        <p className="text-xs text-red-600 bg-red-50 rounded px-2 py-1">{error}</p>
      )}

      {/* Save button */}
      <button
        onClick={handleSave}
        disabled={saving}
        className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors ${
          success
            ? 'bg-green-100 text-green-700'
            : 'bg-indigo-600 hover:bg-indigo-700 text-white disabled:bg-indigo-400'
        }`}
      >
        {success ? (
          <>
            <CheckCircle2 className="w-4 h-4" /> Saved!
          </>
        ) : saving ? (
          'Saving...'
        ) : (
          <>
            <Save className="w-4 h-4" /> Save Changes
          </>
        )}
      </button>
    </div>
  );
}

export default function MemberDashboard() {
  const { user } = useAuth();
  const [myItems, setMyItems] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [dependencies, setDependencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedItem, setExpandedItem] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [memberItems, deps, all] = await Promise.all([
        workItemsApi.getByMember(user.id),
        dependenciesApi.getAll(),
        workItemsApi.getAll(),
      ]);
      setMyItems(memberItems);
      setDependencies(deps);
      setAllItems(all);
    } catch (err) {
      setError('Failed to load your work items.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user.id]);

  // Stats
  const stats = useMemo(() => ({
    total: myItems.length,
    blocked: myItems.filter(i => i.status === 'blocked').length,
    inProgress: myItems.filter(i => i.status === 'in-progress').length,
    done: myItems.filter(i => i.status === 'done').length,
  }), [myItems]);

  // Downstream impact: other items that are blocked waiting on MY items.
  // Each entry is { item, dep, myItem } — one entry per dependency edge.
  const downstreamItems = useMemo(() => {
    const myItemIds = new Set(myItems.map(i => i.id));

    return dependencies
      .filter(dep => myItemIds.has(dep.predecessor_id))
      .map(dep => {
        const successorItem = allItems.find(i => i.id === dep.successor_id);
        const myItem = myItems.find(i => i.id === dep.predecessor_id);
        return successorItem ? { item: successorItem, dep, myItem } : null;
      })
      .filter(Boolean);
  }, [myItems, dependencies, allItems]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-500">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Welcome back, {user.username}!
          </h1>
          <p className="text-slate-500 text-sm mt-1">Your personal work dashboard</p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50 shadow-sm transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* Skills */}
      {user.skills?.length > 0 && (
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          <span className="text-sm text-slate-500">Your skills:</span>
          {user.skills.map(skill => (
            <span key={skill} className="px-2 py-0.5 text-xs bg-indigo-100 text-indigo-700 rounded-full border border-indigo-200">
              {skill}
            </span>
          ))}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-6">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={ListChecks} label="My Items" value={stats.total} color="slate" />
        <StatCard icon={AlertCircle} label="Blocked" value={stats.blocked} color="red" />
        <StatCard icon={Play} label="In Progress" value={stats.inProgress} color="blue" />
        <StatCard icon={CheckCircle2} label="Done" value={stats.done} color="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* My Work Items */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
              <ListChecks className="w-5 h-5 text-indigo-500" />
              <h2 className="text-base font-semibold text-slate-800">My Assigned Work Items</h2>
              <span className="ml-auto text-xs text-slate-400">{myItems.length} items</span>
            </div>
            <div className="divide-y divide-slate-100">
              {myItems.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-8">No items assigned to you.</p>
              ) : (
                myItems.map(item => (
                  <div key={item.id} className="p-4">
                    {/* Item header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-slate-800 truncate">{item.title}</h3>
                        {item.description && (
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{item.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <PriorityBadge priority={item.priority} />
                        <StatusBadge status={item.status} />
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-2">
                      <ProgressBar progress={item.progress} status={item.status} />
                    </div>

                    {/* Skills */}
                    {Array.isArray(item.required_skills) && item.required_skills.length > 0 && (
                      <div className="flex items-center gap-1 mt-2 flex-wrap">
                        {item.required_skills.map(skill => (
                          <span key={skill} className="px-1.5 py-0.5 text-xs bg-slate-100 text-slate-600 rounded">
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Blocked warning */}
                    {item.status === 'blocked' && (
                      <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600 bg-red-50 rounded px-2 py-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Blocked - waiting on predecessor tasks</span>
                      </div>
                    )}

                    {/* Expand toggle */}
                    <button
                      onClick={() => setExpandedItem(expandedItem === item.id ? null : item.id)}
                      className="mt-2 flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700"
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${expandedItem === item.id ? 'rotate-180' : ''}`}
                      />
                      {expandedItem === item.id ? 'Hide' : 'Update progress'}
                    </button>

                    {/* Update form */}
                    {expandedItem === item.id && (
                      <UpdateItemForm
                        item={item}
                        onUpdated={() => {
                          fetchData();
                          setExpandedItem(null);
                        }}
                      />
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Downstream Impact */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-amber-500" />
              <h2 className="text-base font-semibold text-slate-800">Downstream Impact</h2>
            </div>
            <div className="p-4">
              {downstreamItems.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-4">
                  No other items depend on your work.
                </p>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-slate-500 mb-2">
                    These items are waiting on your progress:
                  </p>
                  {downstreamItems.map(({ item, dep, myItem }) => (
                    <div key={dep.id} className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <p className="text-sm font-medium text-slate-800 truncate">{item.title}</p>
                        <StatusBadge status={item.status} />
                      </div>
                      <div className="flex items-start gap-1 text-xs text-slate-600 mt-1">
                        <span className="text-amber-500 font-bold mt-0.5">→</span>
                        <span>
                          Waiting on your{' '}
                          <strong className="text-slate-800">{myItem?.title ?? dep.predecessor_title ?? 'task'}</strong>
                          {' '}({dep.type === 'full' ? '100% complete' : `${dep.threshold}% required`})
                        </span>
                      </div>
                      {item.assignee_username && item.assignee_username !== user.username && (
                        <p className="text-xs text-slate-400 mt-1.5">
                          Assigned to: {item.assignee_username}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
