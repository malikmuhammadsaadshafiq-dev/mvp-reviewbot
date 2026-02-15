'use client';

import { useState, useEffect } from 'react';
import { LoadingSpinner } from './LoadingSpinner';

interface HistoryItem {
  id: string;
  filename: string;
  timestamp: string;
  summary: {
    totalIssues: number;
    critical: number;
  };
}

export function HistoryPanel() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await fetch('/api/history');
      if (!response.ok) throw new Error('Failed to fetch history');
      const data = await response.json();
      setHistory(data.history || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-4">
        <LoadingSpinner className="h-6 w-6" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-red-600 text-sm p-4">
        Error loading history: {error}
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="text-gray-500 text-sm p-4 text-center italic">
        No analyses yet. Submit code to see history.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="font-semibold text-gray-900 mb-3">Recent Analyses</h3>
      {history.map((item) => (
        <div
          key={item.id}
          className="w-full text-left p-3 rounded-md border border-gray-200 bg-gray-50 text-sm"
        >
          <div className="flex justify-between items-start">
            <span className="font-medium text-gray-900 truncate">{item.filename}</span>
            <span className={`text-xs px-2 py-1 rounded-full ${
              item.summary.critical > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
            }`}>
              {item.summary.totalIssues} issues
            </span>
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {new Date(item.timestamp).toLocaleString()}
          </div>
        </div>
      ))}
    </div>
  );
}