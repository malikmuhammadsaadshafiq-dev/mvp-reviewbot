'use client';

import { useState } from 'react';
import { CodeInput } from '@/components/CodeInput';
import { ReviewResults } from '@/components/ReviewResults';
import { HistoryPanel } from '@/components/HistoryPanel';
import { LoadingSpinner } from '@/components/LoadingSpinner';

export default function Home() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async (code: string, filename: string) => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, filename })
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 text-white p-2 rounded-lg">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">ReviewBot</h1>
                <p className="text-xs text-gray-500">AI-Powered Code Review</p>
              </div>
            </div>
            <div className="text-sm text-gray-500 hidden sm:block">
              Security & Performance Analysis
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-4 sticky top-4">
              <HistoryPanel />
            </div>
          </div>

          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Submit Code for Review</h2>
              <CodeInput onSubmit={handleAnalyze} isLoading={loading} />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-800">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                  <span className="font-medium">Error: {error}</span>
                </div>
              </div>
            )}

            {loading && (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <LoadingSpinner className="h-12 w-12 mx-auto mb-4" />
                <p className="text-gray-600">AI is analyzing your code for security and performance issues...</p>
                <p className="text-sm text-gray-400 mt-2">This may take a few seconds</p>
              </div>
            )}

            {!loading && result && (
              <div className="bg-white rounded-lg shadow p-6">
                <ReviewResults result={result} />
              </div>
            )}

            {!loading && !result && !error && (
              <div className="bg-white rounded-lg shadow p-12 text-center text-gray-500">
                <div className="text-4xl mb-4">🤖</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">Ready to Review</h3>
                <p className="max-w-md mx-auto">
                  Paste your code diff above to analyze for SQL injection, XSS vulnerabilities, 
                  hardcoded secrets, and performance anti-patterns like N+1 queries.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}