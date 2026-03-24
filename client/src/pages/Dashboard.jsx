import React, { useEffect, useState, useMemo } from 'react';
import { Search, TrendingUp, Award, Target, Zap, RotateCcw } from 'lucide-react';
import api from '../utils/api';
import TopicCard from '../components/TopicCard';
import { useProgress } from '../context/ProgressContext';

const DIFFICULTY_FILTERS = ['All', 'Easy', 'Medium', 'Hard'];

export default function Dashboard() {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statsData, setStatsData] = useState(null);
  const { totalCompleted, progressMap } = useProgress();

  useEffect(() => {
    const fetchTopics = async () => {
      try {
        const [topicsRes, statsRes] = await Promise.all([
          api.get('/topics'),
          api.get('/progress/stats'),
        ]);
        setTopics(topicsRes.data.data.topics);
        setStatsData(statsRes.data.data);
      } catch (err) {
        console.error('Failed to fetch topics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTopics();
  }, []);

  // Re-calculate completedCount from progressMap for real-time updates
  const topicsWithLiveProgress = useMemo(() => {
    return topics.map((topic) => {
      const completed = Object.entries(progressMap)
        .filter(([, v]) => v.completed)
        .length;
      return { ...topic, completedCount: topic.completedCount };
    });
  }, [topics, progressMap]);

  const filteredTopics = useMemo(() => {
    if (!search.trim()) return topicsWithLiveProgress;
    const q = search.toLowerCase();
    return topicsWithLiveProgress.filter(
      (t) => t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
    );
  }, [topicsWithLiveProgress, search]);

  const totalProblems = topics.reduce((sum, t) => sum + (t.totalProblems || 0), 0);
  const overallPct = totalProblems > 0 ? Math.round((totalCompleted / totalProblems) * 100) : 0;

  const stats = [
    { label: 'Total Solved', value: totalCompleted, icon: TrendingUp, color: 'text-primary-400', bg: 'bg-primary-500/10 border-primary-500/20' },
    { label: 'Easy', value: statsData?.difficultyBreakdown?.Easy || 0, icon: Award, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
    { label: 'Medium', value: statsData?.difficultyBreakdown?.Medium || 0, icon: Target, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
    { label: 'Hard', value: statsData?.difficultyBreakdown?.Hard || 0, icon: Zap, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Loading DSA Sheet...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero section */}
      <div className="mb-8 animate-fade-in">
        <h1 className="text-3xl font-bold text-slate-100 mb-1">
          DSA Practice Sheet
        </h1>
        <p className="text-slate-500">
          Track your progress across {topics.length} topics · {totalProblems} problems total
        </p>
      </div>

      {/* Overall progress bar */}
      <div className="card p-5 mb-6 animate-fade-in">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-200">Overall Progress</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {totalCompleted} of {totalProblems} problems completed
            </p>
          </div>
          <span className="text-2xl font-bold text-gradient">{overallPct}%</span>
        </div>
        <div className="w-full h-3 bg-slate-700/50 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-primary-600 to-blue-400 rounded-full transition-all duration-700"
            style={{ width: `${overallPct}%` }}
          />
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8 animate-fade-in">
        {stats.map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className={`card border p-4 flex items-center gap-3 ${bg}`}>
            <Icon size={20} className={color} />
            <div>
              <p className="text-xl font-bold text-slate-100">{value}</p>
              <p className="text-xs text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search topics..."
          className="input-field pl-9 pr-4"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
          >
            <RotateCcw size={14} />
          </button>
        )}
      </div>

      {/* Topics grid */}
      {filteredTopics.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <p className="text-lg mb-1">No topics found</p>
          <p className="text-sm">Try a different search term</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTopics.map((topic) => (
            <TopicCard key={topic._id} topic={topic} />
          ))}
        </div>
      )}
    </div>
  );
}
