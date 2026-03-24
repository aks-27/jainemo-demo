import React from 'react';

export default function ProgressBar({ completed, total, percentage, showLabel = true, size = 'md' }) {
  const heights = { sm: 'h-1', md: 'h-2', lg: 'h-3' };

  const color =
    percentage >= 80
      ? 'bg-emerald-500'
      : percentage >= 50
      ? 'bg-primary-500'
      : percentage >= 25
      ? 'bg-amber-500'
      : 'bg-slate-500';

  return (
    <div className="w-full">
      <div className={`w-full bg-slate-700/50 rounded-full overflow-hidden ${heights[size]}`}>
        <div
          className={`${heights[size]} ${color} rounded-full transition-all duration-500 ease-out`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <p className="text-xs text-slate-500 mt-1">
          {completed}/{total} completed
        </p>
      )}
    </div>
  );
}
