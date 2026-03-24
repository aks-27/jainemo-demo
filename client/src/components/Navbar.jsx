import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Code2, Menu, X, User, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProgress } from '../context/ProgressContext';
import toast from 'react-hot-toast';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { totalCompleted } = useProgress();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-50 bg-dark-900/90 backdrop-blur border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center group-hover:bg-primary-500 transition-colors">
              <Code2 size={18} className="text-white" />
            </div>
            <span className="text-lg font-bold text-gradient">DSA Sheet</span>
          </Link>

          {/* Desktop nav */}
          {user && (
            <div className="hidden md:flex items-center gap-6">
              <div className="flex items-center gap-1.5 text-sm text-slate-400">
                <TrendingUp size={14} className="text-primary-400" />
                <span>{totalCompleted} solved</span>
              </div>

              <div className="flex items-center gap-2 px-3 py-1.5 bg-dark-800 rounded-lg border border-slate-700">
                <User size={14} className="text-slate-400" />
                <span className="text-sm text-slate-300">{user.name}</span>
                <span className="text-xs px-1.5 py-0.5 bg-primary-600/20 text-primary-400 rounded border border-primary-500/30">
                  {user.role}
                </span>
              </div>

              <button onClick={handleLogout} className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-red-400 transition-colors">
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            </div>
          )}

          {/* Mobile menu button */}
          {user && (
            <button onClick={() => setMenuOpen(!menuOpen)} className="md:hidden text-slate-400 hover:text-slate-200">
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          )}
        </div>

        {/* Mobile menu */}
        {menuOpen && user && (
          <div className="md:hidden border-t border-slate-800 py-3 space-y-3 animate-fade-in">
            <div className="flex items-center gap-2 text-sm text-slate-300">
              <User size={14} className="text-slate-400" />
              {user.name}
              <span className="text-xs px-1.5 py-0.5 bg-primary-600/20 text-primary-400 rounded">
                {user.role}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-slate-400">
              <TrendingUp size={14} className="text-primary-400" />
              {totalCompleted} problems solved
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-sm text-red-400 hover:text-red-300"
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
