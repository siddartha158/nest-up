import React, { useState, useEffect, useMemo } from 'react';
import { workItemsApi, dependenciesApi, usersApi } from '../api/index.js';
import ProcessFlow from '../components/ProcessFlow.jsx';
import WorkItemCard from '../components/WorkItemCard.jsx';
import { StatusBadge, PriorityBadge } from '../components/WorkItemCard.jsx';
import {
  ListChecks, AlertCircle, Play, CheckCircle2,
  Users, TrendingUp, RefreshCw, GitBranch, ChevronRight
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

export default function AdminDashboard() {
  const [workItems, setWorkItems] = useState([]);
  const [dependencies, setDependencies] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [items, deps, allUsers] = await Promise.all([
        workItemsApi.getAll(),
        dependenciesApi.getAll(),
        usersApi.getAll(),
      ]);
      setWorkItems(items);
      setDependencies(deps);
      setUsers(allUsers.filter(u => u.role === 'member'));
      setLastRefresh(new Date());
    } catch (err) {
      setError('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Computed stats
  const stats = useMemo(() => ({
    total: workItems.length,
    blocked: workItems.filter(i => i.status === 'blocked').length,
    inProgress: workItems.filter(i => i.status === 'in-progress').length,
    done: workItems.filter(i => i.status === 'done').length,
  }), [workItems]);

  // Member workload
  const memberWorkload = useMemo(() => {
    return users.map(user => {
      const assigned = workItems.filter(i => i.assigned_to === user.id);
      return {
        ...user,
        total: assigned.length,
        blocked: assigned.filter(i => i.status === 'blocked').length,
        inProgress: assigned.filter(i => i.status === 'in-progress').length,
        done: assigned.filter(i => i.status === 'done').length,
      };
    });
  }, [users, workItems]);

  // Bottlenecks: items with most successors (blocking most others)
  const bottlenecks = useMemo(() => {
    const successorCount = new Map();
    dependencies.forEach(dep => {
      successorCount.set(dep.predecessor_id, (successorCount.get(dep.predecessor_id) || 0) + 1);
    });

    return workItems
      .filter(item => (successorCount.get(item.id) || 0) > 0)
      .map(item => ({ ...item, blockingCount: successorCount.get(item.id) || 0 }))
      .sort((a, b) => b.blockingCount - a.blockingCount)
      .slice(0, 5);
  }, [workItems, dependencies]);

  // Recent items (last 5)
  const recentItems = useMemo(() => [...workItems].slice(0, 5), [workItems]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-500">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">
            Last updated: {lastRefresh.toLocaleTimeString()}
          </p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50 shadow-sm transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-6">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={ListChecks} label="Total Items" value={stats.total} color="slate" />
        <StatCard icon={AlertCircle} label="Blocked" value={stats.blocked} color="red" />
        <StatCard icon={Play} label="In Progress" value={stats.inProgress} color="blue" />
        <StatCard icon={CheckCircle2} label="Done" value={stats.done} color="green" />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Member Workload */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-500" />
            <h2 className="text-base font-semibold text-slate-800">Member Workload</h2>
          </div>
          <div className="p-4">
            {memberWorkload.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-4">No members yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-slate-500 text-xs uppercase tracking-wider">
                      <th className="text-left py-2 px-3">Member</th>
                      <th className="text-center py-2 px-3">Total</th>
                      <th className="text-center py-2 px-3">Blocked</th>
                      <th className="text-center py-2 px-3">In Progress</th>
                      <th className="text-center py-2 px-3">Done</th>
                      <th className="text-left py-2 px-3">Workload</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {memberWorkload.map(member => (
                      <tr key={member.id} className="hover:bg-slate-50">
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                              {member.username[0].toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium text-slate-800">{member.username}</p>
                              <p className="text-xs text-slate-400">{member.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center font-semibold text-slate-700">{member.total}</td>
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${member.blocked > 0 ? 'bg-red-100 text-red-700' : 'text-slate-400'}`}>
                            {member.blocked}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${member.inProgress > 0 ? 'bg-blue-100 text-blue-700' : 'text-slate-400'}`}>
                            {member.inProgress}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${member.done > 0 ? 'bg-green-100 text-green-700' : 'text-slate-400'}`}>
                            {member.done}
                          </span>
                        </td>
                        <td className="py-3 px-3 min-w-[100px]">
                          {member.total > 0 ? (
                            <div className="w-full bg-slate-200 rounded-full h-1.5">
                              <div
                                className="h-1.5 rounded-full bg-green-500"
                                style={{ width: `${(member.done / member.total) * 100}%` }}
                              />
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">No items</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Bottlenecks */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-semibold text-slate-800">Bottlenecks</h2>
          </div>
          <div className="p-4">
            {bottlenecks.length === 0 ? (
              <p className="text-slate-400 text-sm text-center py-4">No bottlenecks detected.</p>
            ) : (
              <div className="space-y-3">
                {bottlenecks.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg bg-slate-50">
                    <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-xs font-bold shrink-0">
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{item.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <StatusBadge status={item.status} />
                        <span className="text-xs text-slate-500">
                          Blocking {item.blockingCount} item{item.blockingCount !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-slate-500">{item.progress}%</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Process Flow Diagram */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm mb-8">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <GitBranch className="w-5 h-5 text-indigo-500" />
          <h2 className="text-base font-semibold text-slate-800">Process Flow Diagram</h2>
          <span className="ml-auto text-xs text-slate-400">{workItems.length} items · {dependencies.length} dependencies</span>
        </div>
        <div className="p-4" style={{ height: 500 }}>
          <ProcessFlow workItems={workItems} dependencies={dependencies} />
        </div>
      </div>

      {/* Recent Work Items */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <ListChecks className="w-5 h-5 text-indigo-500" />
          <h2 className="text-base font-semibold text-slate-800">Recent Work Items</h2>
          <a href="/admin/work-items" className="ml-auto text-xs text-indigo-600 hover:text-indigo-700 flex items-center gap-1">
            View all <ChevronRight className="w-3 h-3" />
          </a>
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recentItems.length === 0 ? (
            <p className="col-span-3 text-slate-400 text-sm text-center py-4">No work items yet.</p>
          ) : (
            recentItems.map(item => (
              <WorkItemCard key={item.id} item={item} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
