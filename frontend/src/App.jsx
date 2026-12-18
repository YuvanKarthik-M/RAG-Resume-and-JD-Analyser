import { useCallback, useEffect, useState } from "react";
import DropZone from "./components/DropZone";
import LoadingView from "./components/LoadingView";
import ResultsView from "./components/ResultsView";
import {
  AlertIcon,
  ArrowRightIcon,
  BriefcaseIcon,
  FilePdfIcon,
  MissingIcon,
  MoonIcon,
  SunIcon,
} from "./components/Icons";

const API_BASE = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const API_URL = `${API_BASE}/analyze`;
const HEALTH_URL = `${API_BASE}/health`;
const MAX_JD_CHARS = 8000;
const MIN_JD_CHARS = 30;

const SAMPLE_JD = `We are hiring a Junior Full Stack Developer.
You should know React, Node.js and REST APIs. Experience with MongoDB is a plus.
Familiarity with Docker and AWS is preferred. Good problem solving skills.`;

function getInitialTheme() {
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "dark" || attr === "light") return attr;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function StepPill({ num, label, state }) {
  const pillStyle =
    state === "active"
      ? "bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
      : state === "done"
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-slate-500 dark:text-slate-400";

  const idxStyle =
    state === "active"
      ? "border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500"
      : state === "done"
        ? "border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-400/30 dark:bg-emerald-500/12 dark:text-emerald-400"
        : "border-slate-200 bg-slate-50 dark:border-gray-800 dark:bg-[#182234]";

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.8rem] font-semibold transition-colors ${pillStyle}`}>
      <span className={`inline-flex h-[18px] w-[18px] items-center justify-center rounded-full border font-mono text-[0.72rem] ${idxStyle}`}>
        {num}
      </span>
      <span>{label}</span>
    </span>
  );
}

export default function App() {
  const [view, setView] = useState("input");
  const [file, setFile] = useState(null);
  const [jd, setJd] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [theme, setTheme] = useState(getInitialTheme);
  const [apiStatus, setApiStatus] = useState("checking");

  const pingHealth = useCallback(async (signal) => {
    try {
      const res = await fetch(HEALTH_URL, { signal });
      return res.ok ? "online" : "offline";
    } catch {
      return "offline";
    }
  }, []);

  const checkHealth = useCallback(async () => {
    setApiStatus("checking");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const status = await pingHealth(controller.signal);
    clearTimeout(timeout);
    setApiStatus(status);
  }, [pingHealth]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    pingHealth(controller.signal).then((status) => {
      clearTimeout(timeout);
      if (active) setApiStatus(status);
    });
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [pingHealth]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* ignore storage errors */
    }
  }, [theme]);

  const jdTrimmedLen = jd.trim().length;
  const jdTooLong = jdTrimmedLen > MAX_JD_CHARS;
  const jdReady = jdTrimmedLen >= MIN_JD_CHARS && !jdTooLong;
  const isFormReady = Boolean(file) && jdReady;

  async function analyze() {
    setError("");
    if (!file) {
      setError("Please upload your resume as a PDF first.");
      return;
    }
    if (jdTrimmedLen < MIN_JD_CHARS) {
      setError(`Paste a longer job description (at least ${MIN_JD_CHARS} characters).`);
      return;
    }
    if (jdTooLong) {
      setError(`Job description exceeds the ${MAX_JD_CHARS.toLocaleString()} character limit.`);
      return;
    }

    const body = new FormData();
    body.append("resume", file);
    body.append("jd_text", jd);

    setView("loading");
    try {
      const res = await fetch(API_URL, { method: "POST", body });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Something went wrong during analysis.");
      setApiStatus("online");
      setResult(data);
      setView("results");
    } catch (e) {
      if (e instanceof TypeError) {
        setApiStatus("offline");
        setError("Can't reach the backend server. Check that the backend API is running and try again.");
      } else {
        setError(e.message || "Unexpected error occurred.");
      }
      setView("input");
    }
  }

  function reset() {
    setFile(null);
    setJd("");
    setResult(null);
    setError("");
    setView("input");
  }

  function handleTextareaKeyDown(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && isFormReady) {
      e.preventDefault();
      analyze();
    }
  }

  const currentStep = view === "input" ? 1 : view === "loading" ? 2 : 3;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/80 backdrop-blur-md dark:border-gray-800 dark:bg-[#111827]/80">
        <div className="mx-auto flex max-w-[1060px] items-center justify-between gap-4 px-6 py-3 max-md:px-4 max-md:py-2.5">
          <div className="inline-flex items-center gap-2.5 text-[1.25rem] font-extrabold tracking-[-0.02em] text-slate-900 dark:text-slate-100">
            <span className="inline-flex items-center">
              <img
                src="/Logo.png"
                alt="ShortList logo"
                className="block h-7 w-7 rounded-[7px] object-contain"
              />
            </span>
            <span>ShortList</span>
          </div>

          <nav className="hidden items-center gap-2 md:inline-flex" aria-label="Analysis workflow">
            <StepPill num={1} label="Inputs" state={currentStep === 1 ? "active" : "done"} />
            <span className="h-px w-3.5 bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
            <StepPill
              num={2}
              label="RAG Analysis"
              state={currentStep === 2 ? "active" : currentStep > 2 ? "done" : "pending"}
            />
            <span className="h-px w-3.5 bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
            <StepPill num={3} label="Report" state={currentStep === 3 ? "active" : "pending"} />
          </nav>

          <div className="inline-flex items-center gap-2.5">
            <button
              type="button"
              className={`inline-flex items-center gap-[7px] rounded-full border bg-white px-[11px] py-[5px] text-[0.78rem] font-semibold transition-colors hover:bg-slate-100 dark:bg-[#111827] dark:hover:bg-slate-800 ${
                apiStatus === "offline"
                  ? "border-rose-200 text-rose-600 dark:border-rose-400/30 dark:text-rose-400"
                  : apiStatus === "online"
                    ? "border-slate-200 text-slate-700 dark:border-gray-800 dark:text-slate-300"
                    : "border-slate-200 text-slate-500 dark:border-gray-800 dark:text-slate-400"
              }`}
              onClick={checkHealth}
              title="Click to re-check backend API status"
            >
              <span
                className={`h-[7px] w-[7px] rounded-full ${
                  apiStatus === "online"
                    ? "bg-emerald-600 shadow-[0_0_0_3px_#ecfdf5] dark:bg-emerald-400 dark:shadow-[0_0_0_3px_rgba(16,185,129,0.12)]"
                    : apiStatus === "offline"
                      ? "bg-rose-600 shadow-[0_0_0_3px_#fff1f2] dark:bg-rose-400 dark:shadow-[0_0_0_3px_rgba(244,63,94,0.13)]"
                      : "bg-slate-400"
                }`}
                aria-hidden="true"
              />
              <span>
                {apiStatus === "online"
                  ? "API ready"
                  : apiStatus === "offline"
                    ? "API offline"
                    : "Checking API"}
              </span>
            </button>

            <button
              type="button"
              className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-[10px] border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-gray-800 dark:bg-[#111827] dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <SunIcon size={17} /> : <MoonIcon size={17} />}
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div
          className="no-print animate-toast fixed top-[72px] right-6 z-50 flex max-w-[420px] items-start gap-2.5 rounded-xl border border-rose-200 bg-white/90 px-3.5 py-3 text-[0.88rem] font-semibold text-rose-600 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.18)] backdrop-blur-md max-sm:top-16 max-sm:right-4 max-sm:left-4 max-sm:max-w-none dark:border-rose-400/30 dark:bg-[#111827]/90 dark:text-rose-400 dark:shadow-[0_20px_44px_-12px_rgba(0,0,0,0.6)]"
          role="alert"
        >
          <span className="mt-0.5 inline-flex shrink-0" aria-hidden="true">
            <AlertIcon size={18} />
          </span>
          <span className="flex-1 leading-[1.45]">{error}</span>
          <button
            type="button"
            className="inline-flex shrink-0 items-center justify-center rounded-md border-none bg-transparent p-1 text-rose-600 opacity-80 transition-opacity hover:bg-rose-50 hover:opacity-100 dark:text-rose-400 dark:hover:bg-rose-500/15"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            <MissingIcon size={14} />
          </button>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1060px] flex-1 px-6 pt-9 pb-[72px] max-sm:px-4 max-sm:pt-6 max-sm:pb-14">
        {view === "input" && (
          <>
            <section className="mb-6">
              <h1 className="m-0 text-[clamp(1.1rem,2.9vw,2.15rem)] leading-[1.15] font-extrabold tracking-[-0.03em] text-slate-900 sm:whitespace-nowrap dark:text-slate-100">
                Measure how well your resume fits the role
              </h1>
            </section>

            <section>
              <div className="grid grid-cols-[1fr_1.35fr] items-stretch gap-5 max-[820px]:grid-cols-1">
                <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-[22px] shadow-[0_8px_24px_-4px_rgba(15,23,42,0.07),0_2px_6px_-1px_rgba(15,23,42,0.04)] dark:border-gray-800 dark:bg-[#111827] dark:shadow-[0_10px_28px_-4px_rgba(0,0,0,0.4),0_2px_8px_-1px_rgba(0,0,0,0.25)]">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                        <FilePdfIcon size={17} />
                      </span>
                      <div>
                        <h2 className="m-0 text-[1.05rem] font-bold tracking-[-0.01em] text-slate-900 dark:text-slate-100">
                          Your Resume
                        </h2>
                        <p className="mt-0.5 text-[0.82rem] text-slate-500 dark:text-slate-400">
                          Parsed locally via vector chunks
                        </p>
                      </div>
                    </div>
                  </div>
                  <DropZone
                    file={file}
                    onFile={(f) => {
                      setFile(f);
                      if (f) setError("");
                    }}
                    onError={setError}
                  />
                </div>

                <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-[22px] shadow-[0_8px_24px_-4px_rgba(15,23,42,0.07),0_2px_6px_-1px_rgba(15,23,42,0.04)] dark:border-gray-800 dark:bg-[#111827] dark:shadow-[0_10px_28px_-4px_rgba(0,0,0,0.4),0_2px_8px_-1px_rgba(0,0,0,0.25)]">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                        <BriefcaseIcon size={17} />
                      </span>
                      <div>
                        <h2 className="m-0 text-[1.05rem] font-bold tracking-[-0.01em] text-slate-900 dark:text-slate-100">
                          Job Description
                        </h2>
                        <p className="mt-0.5 text-[0.82rem] text-slate-500 dark:text-slate-400">
                          Paste the responsibilities &amp; qualifications
                        </p>
                      </div>
                    </div>
                    <div className="inline-flex shrink-0 items-center gap-3">
                      {jd.length > 0 && (
                        <button
                          type="button"
                          className="rounded-[7px] border-none bg-transparent px-2 py-1 text-[0.82rem] font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                          onClick={() => setJd("")}
                        >
                          Clear
                        </button>
                      )}
                      <button
                        type="button"
                        className="rounded-[7px] border-none bg-transparent px-2 py-1 text-[0.82rem] font-semibold text-indigo-600 transition-colors hover:bg-indigo-600/10 dark:text-indigo-400 dark:hover:bg-indigo-500/15"
                        onClick={() => {
                          setJd(SAMPLE_JD);
                          setError("");
                        }}
                      >
                        Use sample JD
                      </button>
                    </div>
                  </div>

                  <textarea
                    className={`min-h-[200px] w-full flex-1 resize-y rounded-xl border bg-slate-50 p-3.5 text-[0.93rem] leading-[1.6] text-slate-900 transition-colors focus:bg-white focus:ring-3 focus:ring-indigo-600/10 focus:outline-none dark:bg-[#182234] dark:text-slate-100 dark:focus:bg-[#111827] dark:focus:ring-indigo-500/15 ${
                      jdTooLong
                        ? "border-rose-600 focus:border-rose-600 dark:border-rose-400 dark:focus:border-rose-400"
                        : "border-slate-200 focus:border-indigo-600 dark:border-gray-800 dark:focus:border-indigo-500"
                    }`}
                    rows={10}
                    placeholder="Paste the full job description here (minimum 30 characters)..."
                    value={jd}
                    onChange={(e) => setJd(e.target.value)}
                    onKeyDown={handleTextareaKeyDown}
                    aria-label="Job description"
                  />

                  <div className="mt-2.5 flex items-center justify-between gap-3 text-[0.79rem] text-slate-500 dark:text-slate-400">
                    <span
                      className={
                        jdTooLong
                          ? "font-semibold text-rose-600 dark:text-rose-400"
                          : jdReady
                            ? "font-semibold text-emerald-600 dark:text-emerald-400"
                            : ""
                      }
                    >
                      {jdTooLong
                        ? `Over limit by ${(jdTrimmedLen - MAX_JD_CHARS).toLocaleString()} chars`
                        : jdReady
                          ? "Length looks good"
                          : `Need at least ${Math.max(0, MIN_JD_CHARS - jdTrimmedLen)} more chars`}
                    </span>
                    <span className="font-mono text-[0.78rem]">
                      {jdTrimmedLen.toLocaleString()} / {MAX_JD_CHARS.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-[22px] flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  className={`inline-flex w-full items-center justify-center gap-2.5 rounded-xl border-none bg-indigo-600 px-6 py-[15px] text-base font-bold text-white shadow-[0_6px_20px_-4px_rgba(79,70,229,0.45)] transition-all hover:-translate-y-px hover:bg-indigo-700 hover:shadow-[0_10px_24px_-4px_rgba(79,70,229,0.52)] active:translate-y-0 dark:bg-indigo-500 dark:hover:bg-indigo-400 ${
                    isFormReady ? "" : "opacity-85"
                  }`}
                  onClick={analyze}
                >
                  <span>Analyze resume match</span>
                  <ArrowRightIcon size={17} />
                </button>
                <p className="m-0 text-[0.79rem] text-slate-500 dark:text-slate-400">
                  Tip: press{" "}
                  <kbd className="rounded-[5px] border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[0.73rem] dark:border-slate-700 dark:bg-[#111827]">
                    Ctrl
                  </kbd>{" "}
                  +{" "}
                  <kbd className="rounded-[5px] border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[0.73rem] dark:border-slate-700 dark:bg-[#111827]">
                    Enter
                  </kbd>{" "}
                  inside the job description to analyze
                </p>
              </div>
            </section>
          </>
        )}

        {view === "loading" && <LoadingView fileName={file?.name} />}

        {view === "results" && result && (
          <ResultsView
            result={result}
            fileName={file?.name}
            onEdit={() => setView("input")}
            onReset={reset}
          />
        )}
      </main>
    </div>
  );
}
