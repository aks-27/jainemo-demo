import React, { useState } from 'react';
import { Youtube, ExternalLink, BookOpen, Code2, CheckSquare, Square, ChevronDown, ChevronUp } from 'lucide-react';
import DifficultyBadge from './DifficultyBadge';
import { useProgress } from '../context/ProgressContext';
import toast from 'react-hot-toast';

function ResourceLink({ href, icon: Icon, label, colorClass }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md border transition-colors ${colorClass}`}
      onClick={(e) => e.stopPropagation()}
    >
      <Icon size={12} />
      <span>{label}</span>
    </a>
  );
}

export default function ProblemRow({ problem, index }) {
  const { isCompleted, toggleProblem } = useProgress();
  const [expanded, setExpanded] = useState(false);
  const [toggling, setToggling] = useState(false);

  const completed = isCompleted(problem._id);

  const handleToggle = async (e) => {
    e.stopPropagation();
    if (toggling) return;
    setToggling(true);
    try {
      await toggleProblem(problem._id);
      toast.success(completed ? 'Marked as pending' : 'Marked as completed!', {
        icon: completed ? '↩️' : '✅',
        duration: 1500,
      });
    } catch {
      toast.error('Failed to update progress');
    } finally {
      setToggling(false);
    }
  };

  const { resources = {} } = problem;

  return (
    <div
      className={`border-b border-slate-800/50 last:border-0 transition-colors duration-150 ${
        completed ? 'bg-emerald-500/5' : 'hover:bg-dark-850/50'
      }`}
    >
      {/* Main row */}
      <div
        className="flex items-center gap-3 px-4 py-3 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        {/* Checkbox */}
        <button
          onClick={handleToggle}
          disabled={toggling}
          className={`flex-shrink-0 transition-all duration-150 ${
            toggling ? 'opacity-50' : 'hover:scale-110'
          }`}
          aria-label={completed ? 'Mark as incomplete' : 'Mark as complete'}
        >
          {completed ? (
            <CheckSquare size={20} className="text-emerald-400" />
          ) : (
            <Square size={20} className="text-slate-500 hover:text-primary-400" />
          )}
        </button>

        {/* Number */}
        <span className="text-xs text-slate-600 w-6 text-center flex-shrink-0">{index + 1}</span>

        {/* Title + subtopic */}
        <div className="flex-1 min-w-0">
          <p className={`text-sm font-medium truncate ${completed ? 'text-slate-400 line-through decoration-slate-600' : 'text-slate-200'}`}>
            {problem.title}
          </p>
          {problem.subtopic && (
            <p className="text-xs text-slate-600 mt-0.5 truncate">{problem.subtopic}</p>
          )}
        </div>

        {/* Tags (desktop) */}
        <div className="hidden md:flex items-center gap-1.5 flex-shrink-0">
          {problem.tags?.slice(0, 2).map((tag) => (
            <span key={tag} className="text-xs px-1.5 py-0.5 bg-slate-800 text-slate-500 rounded border border-slate-700">
              {tag}
            </span>
          ))}
        </div>

        {/* Difficulty */}
        <DifficultyBadge difficulty={problem.difficulty} />

        {/* Expand indicator */}
        <button className="text-slate-600 hover:text-slate-400 flex-shrink-0 ml-1">
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {/* Expanded resources */}
      {expanded && (
        <div className="px-4 pb-3 ml-9 animate-slide-up">
          <div className="flex flex-wrap gap-2 mt-1">
            <ResourceLink
              href={resources.youtube}
              icon={Youtube}
              label="YouTube"
              colorClass="bg-red-500/10 text-red-400 border-red-500/30 hover:bg-red-500/20"
            />
            <ResourceLink
              href={resources.leetcode}
              icon={Code2}
              label="LeetCode"
              colorClass="bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20"
            />
            <ResourceLink
              href={resources.codeforces}
              icon={ExternalLink}
              label="Codeforces"
              colorClass="bg-blue-500/10 text-blue-400 border-blue-500/30 hover:bg-blue-500/20"
            />
            <ResourceLink
              href={resources.article}
              icon={BookOpen}
              label="Article"
              colorClass="bg-purple-500/10 text-purple-400 border-purple-500/30 hover:bg-purple-500/20"
            />
          </div>
          {problem.description && (
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">{problem.description}</p>
          )}
          {/* Mobile tags */}
          <div className="md:hidden flex flex-wrap gap-1 mt-2">
            {problem.tags?.map((tag) => (
              <span key={tag} className="text-xs px-1.5 py-0.5 bg-slate-800 text-slate-500 rounded border border-slate-700">
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
