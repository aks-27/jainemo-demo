import React, { createContext, useContext, useEffect, useReducer, useCallback } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';

const ProgressContext = createContext(null);

// progressMap: { [problemId]: { completed: bool, completedAt: Date, notes: string } }
const initialState = {
  progressMap: {},
  loading: false,
  totalCompleted: 0,
};

function progressReducer(state, action) {
  switch (action.type) {
    case 'SET_PROGRESS': {
      const totalCompleted = Object.values(action.payload).filter((p) => p.completed).length;
      return { ...state, progressMap: action.payload, totalCompleted };
    }
    case 'TOGGLE_PROBLEM': {
      const { problemId, completed, completedAt } = action.payload;
      const updated = {
        ...state.progressMap,
        [problemId]: {
          ...(state.progressMap[problemId] || {}),
          completed,
          completedAt,
        },
      };
      const totalCompleted = Object.values(updated).filter((p) => p.completed).length;
      return { ...state, progressMap: updated, totalCompleted };
    }
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

export function ProgressProvider({ children }) {
  const [state, dispatch] = useReducer(progressReducer, initialState);
  const { user } = useAuth();

  // Load all progress when user logs in
  useEffect(() => {
    if (!user) {
      dispatch({ type: 'RESET' });
      return;
    }
    const fetchProgress = async () => {
      dispatch({ type: 'SET_LOADING', payload: true });
      try {
        const { data } = await api.get('/progress');
        dispatch({ type: 'SET_PROGRESS', payload: data.data.progress });
      } catch (err) {
        console.error('Failed to fetch progress:', err);
      } finally {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    };
    fetchProgress();
  }, [user]);

  const toggleProblem = useCallback(async (problemId) => {
    // Optimistic update
    const current = state.progressMap[problemId];
    const optimisticCompleted = !(current?.completed ?? false);
    dispatch({
      type: 'TOGGLE_PROBLEM',
      payload: { problemId, completed: optimisticCompleted, completedAt: optimisticCompleted ? new Date() : null },
    });

    try {
      const { data } = await api.post(`/progress/${problemId}/toggle`);
      dispatch({
        type: 'TOGGLE_PROBLEM',
        payload: {
          problemId,
          completed: data.data.completed,
          completedAt: data.data.completedAt,
        },
      });
    } catch (err) {
      // Rollback on error
      dispatch({
        type: 'TOGGLE_PROBLEM',
        payload: { problemId, completed: current?.completed ?? false, completedAt: current?.completedAt ?? null },
      });
      throw err;
    }
  }, [state.progressMap]);

  const isCompleted = useCallback(
    (problemId) => state.progressMap[problemId]?.completed ?? false,
    [state.progressMap]
  );

  const getTopicProgress = useCallback(
    (problems) => {
      if (!problems?.length) return { completed: 0, total: 0, percentage: 0 };
      const completed = problems.filter((p) => isCompleted(p._id)).length;
      return { completed, total: problems.length, percentage: Math.round((completed / problems.length) * 100) };
    },
    [isCompleted]
  );

  return (
    <ProgressContext.Provider value={{ ...state, toggleProblem, isCompleted, getTopicProgress }}>
      {children}
    </ProgressContext.Provider>
  );
}

export const useProgress = () => {
  const context = useContext(ProgressContext);
  if (!context) throw new Error('useProgress must be used within ProgressProvider');
  return context;
};
