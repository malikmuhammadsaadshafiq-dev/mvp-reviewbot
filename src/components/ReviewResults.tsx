'use client';

interface Issue {
  line: number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: 'security' | 'performance';
  title: string;
  description: string;
  suggestion: string;
  code?: string;
}

interface AnalysisResult {
  summary: {
    totalIssues: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  issues: Issue[];
  fallback?: boolean;
  error?: string;
}

interface ReviewResultsProps {
  result: AnalysisResult | null;
}

const severityColors = {
  critical: 'bg-red-100 text-red-800 border-red-200',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  low: 'bg-blue-100 text-blue-800 border-blue-200'
};

const categoryIcons = {
  security: '🔒',
  performance: '⚡'
};

export function ReviewResults({ result }: ReviewResultsProps) {
  if (!result) return null;

  const { summary, issues, fallback, error } = result;

  return (
    <div className="space-y-6">
      {fallback && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 text-sm text-yellow-800">
          <p className="font-medium">⚠️ Running in Fallback Mode</p>
          <p className="mt-1">
            {error 
              ? `AI Service Error: ${error}. Using local pattern matching instead.`
              : 'NVIDIA API key not configured. Using local pattern matching for basic analysis.'}
          </p>
          <p className="mt-1 text-xs">
            Set NVIDIA_API_KEY environment variable for advanced AI-powered analysis.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-red-700">{summary.critical}</div>
          <div className="text-sm text-red-600">Critical</div>
        </div>
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-orange-700">{summary.high}</div>
          <div className="text-sm text-orange-600">High</div>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-yellow-700">{summary.medium}</div>
          <div className="text-sm text-yellow-600">Medium</div>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-700">{summary.low}</div>
          <div className="text-sm text-blue-600">Low</div>
        </div>
      </div>

      {issues.length === 0 ? (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
          <div className="text-4xl mb-2">✅</div>
          <h3 className="text-lg font-medium text-green-800">No issues found!</h3>
          <p className="text-green-600 text-sm mt-1">Your code looks clean. Great job!</p>
        </div>
      ) : (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">
            Found {issues.length} issue{issues.length !== 1 ? 's' : ''}
          </h3>
          
          {issues.map((issue, index) => (
            <div 
              key={index} 
              className={`border rounded-lg p-4 ${severityColors[issue.severity]} bg-opacity-30`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="text-lg">{categoryIcons[issue.category]}</span>
                    <span className="font-semibold">{issue.title}</span>
                    <span className={`text-xs px-2 py-1 rounded-full border ${severityColors[issue.severity]}`}>
                      {issue.severity}
                    </span>
                    <span className="text-xs text-gray-500">Line {issue.line}</span>
                  </div>
                  
                  <p className="text-sm mt-2 opacity-90">{issue.description}</p>
                  
                  {issue.code && (
                    <div className="mt-3 bg-gray-900 text-gray-100 rounded-md p-3 overflow-x-auto">
                      <pre className="text-xs font-mono">{issue.code}</pre>
                    </div>
                  )}
                  
                  <div className="mt-3 bg-white bg-opacity-50 rounded-md p-3 border border-gray-200">
                    <div className="text-xs font-semibold text-gray-700 mb-1">💡 Suggested Fix:</div>
                    <p className="text-sm text-gray-800">{issue.suggestion}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}