import { useMemo, useState } from "react";
import "./App.css";

const resolveApiBaseUrl = () => {
  const raw = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
  return raw.endsWith("/") ? raw.slice(0, -1) : raw;
};

const App = () => {
  const apiBaseUrl = useMemo(resolveApiBaseUrl, []);
  const [query, setQuery] = useState("");
  const [responseText, setResponseText] = useState("");
  const [contextItems, setContextItems] = useState<string[]>([]);
  const [status, setStatus] = useState<string>("Idle");
  const [error, setError] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const promptIdeas = [
    "Summarize the traction milestones in the uploaded pitch deck.",
    "What GTM playbook is recommended for the climate-tech case study?",
    "Compare the fundraising strategy across the latest AI startups.",
  ];

  const runQuery = async () => {
    if (!query.trim()) {
      setError("Please enter a query before running the RAG pipeline.");
      return;
    }

    setIsLoading(true);
    setError("");
    setStatus("Running query...");
    setResponseText("");
    setContextItems([]);

    try {
      const res = await fetch(`${apiBaseUrl}/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim() }),
      });

      if (!res.ok) {
        const detail = await res.text();
        throw new Error(detail || `Request failed with status ${res.status}`);
      }

      const data = await res.json();
      setResponseText(data?.response ?? "No response returned.");
      const normalizedContext = Array.isArray(data?.context)
        ? data.context
            .map((item: unknown) => {
              if (typeof item === "string") return item;
              if (item && typeof item === "object") {
                const record = item as Record<string, unknown>;
                if (typeof record.excerpt === "string") return record.excerpt;
                if (typeof record.summary === "string") return record.summary;
                if (typeof record.source === "string") return record.source;
              }
              return JSON.stringify(item);
            })
            .filter((snippet: string | undefined | null): snippet is string => Boolean(snippet))
        : [];
      setContextItems(normalizedContext);
      setStatus(`Source: ${data?.source || "unknown"} • Time: ${data?.response_time_ms || 0} ms`);
    } catch (err: any) {
      const message = err?.message || "Unable to reach the FoundersAIRAGModel backend.";
      setError(message);
      setStatus("Failed to run query");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <header>
        <div>
          <p className="eyebrow">FoundersAI · Startup Research Co-pilot</p>
          <h1>Turn every founder PDF into an on-demand strategy sherpa.</h1>
          <p className="lede">
            Upload decks once, then interrogate them like a virtual operating partner. Drop a question on the
            left, and FoundersAIRAGModel weaves answers backed by your own data room.
          </p>
        </div>
      </header>

      <main>
        <div className="panel">
          <label htmlFor="query-box">Founder Query</label>
          <textarea
            id="query-box"
            placeholder="e.g. Summarize the fundraising landscape described in the uploaded deck..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={isLoading}
          />
          <div className="quick-prompts">
            <span>Need inspiration?</span>
            <div className="prompt-chips">
              {promptIdeas.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setQuery(idea)}
                  disabled={isLoading}
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>
          <div className="actions">
            <button onClick={runQuery} disabled={isLoading}>
              {isLoading ? "Running..." : "Run Query"}
            </button>
            <button
              type="button"
              className="ghost"
              onClick={() => {
                setQuery("");
                setResponseText("");
                setContextItems([]);
                setError("");
                setStatus("Idle");
              }}
              disabled={isLoading}
            >
              Clear
            </button>
          </div>
        </div>

        <div className="panel">
          <label htmlFor="response-box">Model Output</label>
          <textarea id="response-box" value={responseText} readOnly placeholder="The RAG answer will appear here." />

          <div className="status-bar">
            <span>{status}</span>
            {error && <span className="error">{error}</span>}
          </div>

          {contextItems.length > 0 && (
            <div className="context">
              <p>Context snippets:</p>
              <ul>
                {contextItems.map((snippet, idx) => (
                  <li key={idx}>{snippet}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
