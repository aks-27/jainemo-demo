import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Filter, RotateCcw } from 'lucide-react';
import api from '../utils/api';
import ProblemRow from '../components/ProblemRow';
import ProgressBar from '../components/ProgressBar';
import { useProgress } from '../context/ProgressContext';

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard'];

export default function TopicDetail() {
  const { slug } = useParams();
  const [topic, setTopic] = useState(null);
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [diffFilter, setDiffFilter] = useState('All');
  const [subtopicFilter, setSubtopicFilter] = useState('All');
  const { getTopicProgress, isCompleted } = useProgress();

  useEffect(() => {
    const fetchTopic = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await api.get(`/topics/${slug}`);
        setTopic(data.data.topic);
        setProblems(data.data.problems);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load topic');
      } finally {
        setLoading(false);
      }
    };
    fetchTopic();
  }, [slug]);

  const subtopics = useMemo(() => {
    const set = new Set(problems.map((p) => p.subtopic).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [problems]);

  const filteredProblems = useMemo(() => {
    return problems.filter((p) => {
      const diffMatch = diffFilter === 'All' || p.difficulty === diffFilter;
      const subMatch = subtopicFilter === 'All' || p.subtopic === subtopicFilter;
      return diffMatch && subMatch;
    });
  }, [problems, diffFilter, subtopicFilter]);

  const progress = getTopicProgress(problems);

  // Difficulty counts
  const counts = useMemo(() => {
    return problems.reduce(
      (acc, p) => {
        acc[p.difficulty] = (acc[p.difficulty] || 0) + 1;
        acc.completed += isCompleted(p._id) ? 1 : 0;
        return acc;
      },
      { Easy: 0, Medium: 0, Hard: 0, completed: 0 }
    );
  }, [problems, isCompleted]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-slate-400">{error}</p>
        <Link to="/" className="btn-primary">Go back to Dashboard</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back */}
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-300 mb-6 transition-colors"
      >
        <ArrowLeft size={15} />
        Back to Dashboard
      </Link>

      {/* Topic Header */}
      <div className="card p-6 mb-6 animate-fade-in">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <span className="text-4xl">{topic?.icon}</span>
            <div>
              <h1 className="text-2xl font-bold text-slate-100">{topic?.name}</h1>
              <p className="text-slate-500 text-sm mt-0.5">{topic?.description}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-gradient">{progress.percentage}%</p>
            <p className="text-xs text-slate-500 mt-0.5">{progress.completed}/{progress.total} solved</p>
          </div>
        </div>

        <div className="mt-4">
          <ProgressBar completed={progress.completed} total={progress.total} percentage={progress.percentage} showLabel={false} />
        </div>

        {/* Difficulty breakdown */}
        <div className="flex flex-wrap gap-4 mt-4">
          {[
            { label: 'Easy', count: counts.Easy, color: 'text-emerald-400' },
            { label: 'Medium', count: counts.Medium, color: 'text-amber-400' },
            { label: 'Hard', count: counts.Hard, color: 'text-red-400' },
          ].map(({ label, count, color }) => (
            <div key={label} className="flex items-center gap-1.5">
              <span className={`text-sm font-semibold ${color}`}>{count}</span>
              <span className="text-xs text-slate-500">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-4 animate-fade-in">
        <div className="flex items-center gap-1.5">
          <Filter size={13} className="text-slate-500" />
          <span className="text-xs text-slate-500 font-medium">Difficulty:</span>
        </div>
        <div className="flex gap-1.5">
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              onClick={() => setDiffFilter(d)}
              className={`text-xs px-3 py-1 rounded-full border transition-all ${
                diffFilter === d
                  ? 'bg-primary-600 border-primary-500 text-white'
                  : 'bg-dark-800 border-slate-700 text-slate-400 hover:border-slate-500'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        {subtopics.length > 2 && (
          <>
            <span className="text-slate-700">|</span>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500 font-medium">Subtopic:</span>
            </div>
            <select
              value={subtopicFilter}
              onChange={(e) => setSubtopicFilter(e.target.value)}
              className="text-xs bg-dark-800 border border-slate-700 text-slate-300 rounded-lg px-2 py-1 focus:outline-none focus:border-primary-500"
            >
              {subtopics.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </>
        )}

        {(diffFilter !== 'All' || subtopicFilter !== 'All') && (
          <button
            onClick={() => { setDiffFilter('All'); setSubtopicFilter('All'); }}
            className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1"
          >
            <RotateCcw size={11} /> Reset
          </button>
        )}

        <span className="text-xs text-slate-600 ml-auto">
          {filteredProblems.length} problem{filteredProblems.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Problems list */}
      <div className="card overflow-hidden animate-fade-in">
        {/* Table header */}
        <div className="flex items-center gap-3 px-4 py-2.5 bg-dark-900/50 border-b border-slate-800 text-xs text-slate-500 font-medium">
          <div className="w-5 flex-shrink-0" />
          <div className="w-6 flex-shrink-0 text-center">#</div>
          <div className="flex-1">Problem</div>
          <div className="hidden md:block w-32">Tags</div>
          <div className="w-16 text-center">Difficulty</div>
          <div className="w-5" />
        </div>

        {filteredProblems.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">
            No problems match the selected filters
          </div>
        ) : (
          filteredProblems.map((problem, idx) => (
            <ProblemRow key={problem._id} problem={problem} index={idx} />
          ))
        )}
      </div>
    </div>
  );
}
