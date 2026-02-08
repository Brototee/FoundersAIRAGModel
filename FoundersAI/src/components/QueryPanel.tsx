import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/AuthContext';

interface QueryResultMeta {
  algorithm?: string;
  intent?: string;
  processing_time?: number;
  [k: string]: any;
}

interface QuerySourceItem {
  company?: string;
  title?: string;
  content?: string;
  metrics?: Record<string, string>;
  similarity_score?: number;
  [k: string]: any;
}

interface QueryResponse {
  response: string;
  query: string;
  context: QuerySourceItem[];
  metadata: QueryResultMeta;
  source: string;
  response_time_ms: number;
}

const QueryPanel: React.FC = () => {
  const { user } = useAuth();
  const userId = user?.id;
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QueryResponse | null>(null);
  const [personalizationPreview, setPersonalizationPreview] = useState<string>('');

  // Fetch latest guideline (optional preview)
  useEffect(() => {
    const fetchGuideline = async () => {
      if (!userId) return;
      try {
        const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
        const res = await fetch(`${baseUrl}/user-guideline/${userId}`);
        if (!res.ok) return;
        const body = await res.json();
        if (body?.guideline) {
          // Show only first 250 chars for preview
          setPersonalizationPreview(body.guideline.slice(0, 250));
        }
      } catch (_) {
        // ignore preview errors
      }
    };
    fetchGuideline();
  }, [userId]);

  const runQuery = async () => {
    setError(null);
    setResult(null);
    if (!query.trim()) {
      setError('Enter a question.');
      return;
    }
    if (!userId) {
      setError('User not loaded yet.');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        userId,
        query: query.trim(),
        top_k: 5,
        enable_multi_hop_reasoning: true,
        force_multi_hop: false,
      };
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
      const res = await fetch(`${baseUrl}/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body?.detail || 'Query failed');
      }
      setResult(body as QueryResponse);
    } catch (e: any) {
      setError(e.message || 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-gray-900">Ask the Founders AI Assistant</h2>
      <p className="text-sm text-gray-600">Your assessment answers are now used to personalize responses.</p>
      {personalizationPreview && (
        <div className="text-xs bg-blue-50 border border-blue-100 rounded-md p-3 text-gray-700">
          <strong>Profile context preview:</strong> {personalizationPreview}
          {personalizationPreview.length >= 250 && '…'}
        </div>
      )}
      <textarea
        className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-blue-500 text-sm"
        rows={4}
        placeholder="Ask a strategic startup question (e.g. How do I reduce onboarding friction?)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        disabled={loading}
      />
      <div className="flex items-center gap-3">
        <button
          onClick={runQuery}
          disabled={loading}
          className="px-5 py-2 rounded-lg bg-[#1c6ed0] text-white font-medium hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? 'Thinking…' : 'Run Query'}
        </button>
        {result && (
          <span className="text-xs text-gray-500">Source: {result.source}</span>
        )}
      </div>
      {error && <div className="text-sm text-red-600">{error}</div>}
      {result && (
        <div className="mt-4 border border-gray-200 rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-800">Answer</h3>
          <p className="text-sm whitespace-pre-line text-gray-700">{result.response}</p>
          {result.context?.length > 0 && (
            <details className="text-xs"> 
              <summary className="cursor-pointer font-medium text-gray-600">Sources / Case Studies ({result.context.length})</summary>
              <ul className="mt-2 space-y-2">
                {result.context.map((src, idx) => (
                  <li key={idx} className="border rounded p-2 bg-gray-50">
                    <div className="font-medium">{src.company || src.title || 'Case Study'}</div>
                    {src.metrics && (
                      <div className="text-[10px] text-gray-500">{Object.entries(src.metrics).map(([k,v]) => `${k}: ${v}`).join(', ')}</div>
                    )}
                    {src.similarity_score && (
                      <div className="text-[10px] text-gray-400">Relevance: {src.similarity_score.toFixed(2)}</div>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          )}
          <div className="text-[10px] text-gray-400">Response time: {result.response_time_ms} ms</div>
        </div>
      )}
    </div>
  );
};

export default QueryPanel;
