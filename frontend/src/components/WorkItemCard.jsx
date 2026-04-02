import React from 'react';
import { User, Tag, Clock, AlertCircle } from 'lucide-react';

const priorityConfig = {
  low: { label: 'Low', className: 'bg-slate-100 text-slate-700 border border-slate-200' },
  medium: { label: 'Medium', className: 'bg-blue-100 text-blue-700 border border-blue-200' },
  high: { label: 'High', className: 'bg-amber-100 text-amber-700 border border-amber-200' },
  critical: { label: 'Critical', className: 'bg-red-100 text-red-700 border border-red-200' },
};

const statusConfig = {
  blocked: { label: 'Blocked', className: 'bg-red-100 text-red-700 border border-red-200' },
  'in-progress': { label: 'In Progress', className: 'bg-blue-100 text-blue-700 border border-blue-200' },
  done: { label: 'Done', className: 'bg-green-100 text-green-700 border border-green-200' },
};

export function PriorityBadge({ priority }) {
  const config = priorityConfig[priority] || priorityConfig.medium;
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}

export function StatusBadge({ status }) {
  const config = statusConfig[status] || statusConfig['in-progress'];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}

export function ProgressBar({ progress, status }) {
  const colorClass =
    status === 'done'
      ? 'bg-green-500'
      : status === 'blocked'
      ? 'bg-red-400'
      : 'bg-blue-500';

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-slate-500">Progress</span>
        <span className="text-xs font-semibold text-slate-700">{progress}%</span>
      </div>
      <div className="w-full bg-slate-200 rounded-full h-1.5">
        <div
          className={`h-1.5 rounded-full transition-all duration-300 ${colorClass}`}
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

export default function WorkItemCard({ item, onClick, compact = false }) {
  const skills = Array.isArray(item.required_skills) ? item.required_skills : [];

  return (
    <div
      className={`bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow ${
        onClick ? 'cursor-pointer' : ''
      } ${compact ? 'p-3' : 'p-4'}`}
      onClick={onClick}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className={`font-semibold text-slate-800 leading-tight ${compact ? 'text-sm' : 'text-base'}`}>
          {item.title}
        </h3>
        <div className="flex items-center gap-1.5 shrink-0">
          <PriorityBadge priority={item.priority} />
          <StatusBadge status={item.status} />
        </div>
      </div>

      {/* Description */}
      {!compact && item.description && (
        <p className="text-sm text-slate-500 mb-3 line-clamp-2">{item.description}</p>
      )}

      {/* Progress Bar */}
      <div className="mb-3">
        <ProgressBar progress={item.progress} status={item.status} />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        {/* Assignee */}
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <User className="w-3.5 h-3.5" />
          <span>{item.assignee_username || 'Unassigned'}</span>
        </div>

        {/* Skills */}
        {skills.length > 0 && !compact && (
          <div className="flex items-center gap-1 flex-wrap">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-indigo-50 text-indigo-700 border border-indigo-100"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Blocked warning */}
      {item.status === 'blocked' && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-red-600 bg-red-50 rounded-lg px-2 py-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>Blocked - waiting on dependencies</span>
        </div>
      )}
    </div>
  );
}
