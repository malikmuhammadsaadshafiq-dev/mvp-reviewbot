import { NextRequest, NextResponse } from 'next/server';

declare global {
  var analysisHistory: any[];
}

if (!global.analysisHistory) {
  global.analysisHistory = [];
}

export async function POST(req: NextRequest) {
  try {
    const { code, filename = 'unnamed-file' } = await req.json();
    
    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { error: 'Code is required and must be a string' },
        { status: 400 }
      );
    }

    let analysisResult;

    if (process.env.NVIDIA_API_KEY) {
      try {
        const response = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.NVIDIA_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'moonshotai/kimi-k2.5',
            messages: [
              {
                role: 'system',
                content: `You are an expert code reviewer specializing in security and performance. Analyze code using AST-level understanding.
                
Return a JSON object with this exact structure:
{
  "summary": {
    "totalIssues": number,
    "critical": number,
    "high": number,
    "medium": number,
    "low": number
  },
  "issues": [
    {
      "line": number,
      "severity": "critical" | "high" | "medium" | "low",
      "category": "security" | "performance",
      "title": "string",
      "description": "string",
      "suggestion": "string",
      "code": "string (optional suggested code fix)"
    }
  ]
}

Focus on:
Security: SQL injection (string interpolation in queries), XSS (dangerouslySetInnerHTML, innerHTML), hardcoded secrets (api keys, passwords in code)
Performance: N+1 queries (db calls in loops), unnecessary re-renders (missing useMemo/useCallback), memory leaks in useEffect

Be specific with line numbers and provide actionable fixes.`
              },
              {
                role: 'user',
                content: `Analyze this code:\n\n${code}`
              }
            ],
            max_tokens: 4096,
            temperature: 0.3,
            response_format: { type: 'json_object' }
          })
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`NVIDIA API error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        const content = data.choices[0]?.message?.content;
        
        if (content) {
          try {
            analysisResult = JSON.parse(content);
          } catch (e) {
            analysisResult = {
              summary: { totalIssues: 0, critical: 0, high: 0, medium: 0, low: 0 },
              issues: [],
              error: 'Failed to parse AI response',
              rawResponse: content
            };
          }
        }
      } catch (apiError: any) {
        console.error('NVIDIA API Error:', apiError);
        analysisResult = performFallbackAnalysis(code);
        analysisResult.fallback = true;
        analysisResult.error = apiError.message;
      }
    } else {
      analysisResult = performFallbackAnalysis(code);
      analysisResult.fallback = true;
    }

    const historyEntry = {
      id: Date.now().toString(),
      filename,
      timestamp: new Date().toISOString(),
      summary: analysisResult.summary,
      issues: analysisResult.issues
    };
    
    global.analysisHistory.unshift(historyEntry);
    if (global.analysisHistory.length > 50) {
      global.analysisHistory = global.analysisHistory.slice(0, 50);
    }

    return NextResponse.json(analysisResult);
    
  } catch (error: any) {
    console.error('Analyze route error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

function performFallbackAnalysis(code: string) {
  const issues = [];
  const lines = code.split('\n');
  
  const sqlPattern = /(SELECT|INSERT|UPDATE|DELETE|WHERE).*?\$\{.*?\}|('|").*?\$\{.*?\}.*?\1.*?(FROM|INTO|UPDATE)/i;
  lines.forEach((line, index) => {
    if (sqlPattern.test(line)) {
      issues.push({
        line: index + 1,
        severity: 'critical',
        category: 'security',
        title: 'SQL Injection Risk',
        description: 'String interpolation detected in potential SQL query. This allows SQL injection attacks.',
        suggestion: 'Use parameterized queries: db.query("SELECT * FROM users WHERE id = ?", [userId])',
        code: line.trim()
      });
    }
  });
  
  const xssPattern = /dangerouslySetInnerHTML\s*=\s*\{\s*__html\s*:/;
  lines.forEach((line, index) => {
    if (xssPattern.test(line)) {
      issues.push({
        line: index + 1,
        severity: 'critical',
        category: 'security',
        title: 'Cross-Site Scripting (XSS) Vulnerability',
        description: 'dangerouslySetInnerHTML bypasses React\'s XSS protections.',
        suggestion: 'Use sanitized HTML with DOMPurify or avoid innerHTML entirely.',
        code: line.trim()
      });
    }
  });
  
  const secretPatterns = [
    /(api[_-]?key|apikey|password|secret|token|auth)\s*[=:]\s*["\'][^"\']{8,}["\']/i,
    /(const|let|var)\s+(API_KEY|SECRET|PASSWORD|TOKEN)\s*=\s*["\'][^"\']+["\']/i
  ];
  
  secretPatterns.forEach(pattern => {
    lines.forEach((line, index) => {
      if (pattern.test(line) && !line.includes('process.env') && !line.includes('//')) {
        issues.push({
          line: index + 1,
          severity: 'high',
          category: 'security',
          title: 'Hardcoded Secret Detected',
          description: 'Sensitive credentials found in source code.',
          suggestion: 'Move to environment variables: process.env.API_KEY',
          code: line.trim()
        });
      }
    });
  });
  
  const loopPattern = /(for|while)\s*\(.*\)\s*\{|\.map\s*\(.*=>.*\{/;
  const queryPattern = /await\s+\w+\.(find|query|select|get|fetch)/i;
  
  let inLoop = false;
  let loopStartLine = 0;
  
  lines.forEach((line, index) => {
    if (loopPattern.test(line)) {
      inLoop = true;
      loopStartLine = index;
    }
    if (inLoop && queryPattern.test(line)) {
      issues.push({
        line: index + 1,
        severity: 'medium',
        category: 'performance',
        title: 'N+1 Query Problem',
        description: 'Database query detected inside a loop.',
        suggestion: 'Use batch loading or JOIN queries instead.',
        code: line.trim()
      });
      inLoop = false;
    }
    if (line.includes('}') && inLoop && index > loopStartLine) {
      inLoop = false;
    }
  });
  
  const effectPattern = /useEffect\([^,]+,?\s*\[\s*\]\s*\)/;
  lines.forEach((line, index) => {
    if (effectPattern.test(line)) {
      issues.push({
        line: index + 1,
        severity: 'low',
        category: 'performance',
        title: 'Potential Stale Closure',
        description: 'useEffect with empty dependency array may capture stale state.',
        suggestion: 'Review dependencies or use refs for stable values.',
        code: line.trim()
      });
    }
  });
  
  const mapPattern = /\.map\s*\(.*=>.*<(\w+)/;
  lines.forEach((line, index) => {
    if (mapPattern.test(line) && !line.includes('key=')) {
      issues.push({
        line: index + 1,
        severity: 'medium',
        category: 'performance',
        title: 'Missing React Key Prop',
        description: 'List items rendered without unique keys cause unnecessary re-renders.',
        suggestion: 'Add unique keys: items.map(item => <div key={item.id} />)',
        code: line.trim()
      });
    }
  });

  return {
    summary: {
      totalIssues: issues.length,
      critical: issues.filter((i: any) => i.severity === 'critical').length,
      high: issues.filter((i: any) => i.severity === 'high').length,
      medium: issues.filter((i: any) => i.severity === 'medium').length,
      low: issues.filter((i: any) => i.severity === 'low').length
    },
    issues
  };
}