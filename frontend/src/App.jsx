import { useState } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000/analyze";

const STATUS_LABEL = { matched: "Matched", partial: "Partial", missing: "Missing" };

function ScoreRing({ score }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const level = score >= 70 ? "good" : score >= 40 ? "ok" : "low";
  return (
    <div className={`score-ring ${level}`}>
      <svg viewBox="0 0 120 120" width="140" height="140">
        <circle className="ring-bg" cx="60" cy="60" r={radius} />
        <circle
          className="ring-fg"
          cx="60"
          cy="60"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="score-text">
        <strong>{score}%</strong>
        <span>match</span>
      </div>
    </div>
  );
}

function Group({ title, status, items }) {
  if (items.length === 0) return null;
  return (
    <div className="group">
      <h3>
        <span className={`badge ${status}`}>{title}</span>
        <span className="count">{items.length}</span>
      </h3>
      <div className="chips">
        {items.map((item) => (
          <span key={item} className={`chip ${status}`}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function Results({ result }) {
  return (
    <section className="results">
      <div className="summary">
        <ScoreRing score={result.score} />
        <div className="groups">
          <Group title="Matched" status="matched" items={result.matched} />
          <Group title="Partial" status="partial" items={result.partial} />
          <Group title="Missing" status="missing" items={result.missing} />
        </div>
      </div>

      <h2>Detailed breakdown</h2>
      {result.details.map((d) => (
        <div key={d.requirement} className={`detail ${d.status}`}>
          <div className="detail-head">
            <strong>{d.requirement}</strong>
            <span className={`badge ${d.status}`}>{STATUS_LABEL[d.status]}</span>
          </div>
          <p className="reason">{d.reason}</p>
          {d.suggestion && (
            <p className="tip">
              <b>Tip:</b> {d.suggestion}
            </p>
          )}
          {d.evidence && d.evidence.length > 0 && (
            <details>
              <summary>Resume evidence used</summary>
              <ul>
                {d.evidence.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </details>
          )}
        </div>
      ))}
    </section>
  );
}

export default function App() {
  const [file, setFile] = useState(null);
  const [jd, setJd] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function handleAnalyze() {
    setError("");
    setResult(null);

    if (!file) return setError("Please choose your resume as a PDF.");
    if (jd.trim().length < 30) return setError("Please paste a longer job description.");

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("jd_text", jd);

    setLoading(true);
    try {
      const res = await fetch(API_URL, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Something went wrong.");
      setResult(data);
    } catch (e) {
      if (e instanceof TypeError) {
        setError("Could not reach the server. Is the backend running on port 8000?");
      } else {
        setError(e.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app">
      <header>
        <h1>Resume and JD Analyzer</h1>
        <p>Upload your resume, paste a job description, and see how well they match.</p>
      </header>

      <section className="card">
        <label className="field">
          <span>1. Your resume (PDF)</span>
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files[0] || null)}
          />
          {file && <small>{file.name}</small>}
        </label>

        <label className="field">
          <span>2. Job description</span>
          <textarea
            rows={10}
            placeholder="Paste the full job description here..."
            value={jd}
            onChange={(e) => setJd(e.target.value)}
          />
        </label>

        {error && <div className="error">{error}</div>}

        <button onClick={handleAnalyze} disabled={loading}>
          {loading ? "Analyzing... (this can take 10 to 30 seconds)" : "Analyze match"}
        </button>
      </section>

      {result && <Results result={result} />}
    </main>
  );
}