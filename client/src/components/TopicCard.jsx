import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, CheckCircle2 } from 'lucide-react';
import ProgressBar from './ProgressBar';

export default function TopicCard({ topic }) {
  const { name, slug, description, icon, totalProblems, completedCount = 0 } = topic;
  const percentage = totalProblems > 0 ? Math.round((completedCount / totalProblems) * 100) : 0;
  const isComplete = completedCount === totalProblems && totalProblems > 0;

  return (
    <Link
      to={`/topic/${slug}`}
      className="card p-5 flex flex-col gap-3 hover:border-primary-500/40 hover:bg-dark-800/80 transition-all duration-200 group animate-fade-in"
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{icon}</span>
          <div>
            <h3 className="font-semibold text-slate-100 group-hover:text-primary-300 transition-colors">
              {name}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{totalProblems} problems</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {isComplete && <CheckCircle2 size={16} className="text-emerald-400" />}
          <ChevronRight
            size={18}
            className="text-slate-600 group-hover:text-primary-400 group-hover:translate-x-0.5 transition-all"
          />
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-slate-500 leading-relaxed line-clamp-2">{description}</p>

      {/* Progress */}
      <div className="mt-auto">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-slate-500">Progress</span>
          <span className={`text-xs font-medium ${percentage === 100 ? 'text-emerald-400' : 'text-primary-400'}`}>
            {percentage}%
          </span>
        </div>
        <ProgressBar completed={completedCount} total={totalProblems} percentage={percentage} showLabel={false} size="sm" />
        <p className="text-xs text-slate-600 mt-1">
          {completedCount} / {totalProblems} solved
        </p>
      </div>
    </Link>
  );
}
