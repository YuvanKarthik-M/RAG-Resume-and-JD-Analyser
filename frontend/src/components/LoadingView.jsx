import { useEffect, useState } from "react";
import { CheckIcon, SparklesIcon } from "./Icons";

const STEPS = [
  { label: "Extracting & chunking resume text", detail: "Parsing PDF pages into semantic chunks", at: 0 },
  { label: "Identifying JD requirements", detail: "Pulling core skills and qualifications", at: 3 },
  { label: "Retrieving matching resume evidence", detail: "Running vector similarity search in ChromaDB", at: 7 },
  { label: "Scoring match & crafting feedback", detail: "Evaluating each requirement with the LLM", at: 13 },
];

export default function LoadingView({ fileName }) {
  const [sec, setSec] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const current = STEPS.reduce((acc, step, i) => (sec >= step.at ? i : acc), 0);
  const mins = String(Math.floor(sec / 60)).padStart(2, "0");
  const remSec = String(sec % 60).padStart(2, "0");

  return (
    <section
      className="mx-auto mt-7 max-w-[640px] rounded-[18px] border border-slate-200 bg-white p-[30px] shadow-[0_18px_40px_-12px_rgba(15,23,42,0.12)] dark:border-gray-800 dark:bg-[#111827] dark:shadow-[0_20px_44px_-12px_rgba(0,0,0,0.55)]"
      aria-live="polite"
    >
      <div className="flex items-center gap-4">
        <div
          className="animate-orb inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400"
          aria-hidden="true"
        >
          <SparklesIcon size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="m-0 text-[1.2rem] font-extrabold text-slate-900 dark:text-slate-100">
            Running RAG match analysis
          </h2>
          <p className="mt-0.5 truncate text-[0.87rem] text-slate-500 dark:text-slate-400">
            {fileName
              ? `Comparing "${fileName}" against the job description`
              : "Analyzing your resume against the job description"}
          </p>
        </div>
        <div
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-[5px] font-mono text-[0.85rem] font-semibold text-slate-700 dark:border-gray-800 dark:bg-[#182234] dark:text-slate-300"
          aria-label="Elapsed time"
        >
          {mins}:{remSec}
        </div>
      </div>

      <ol className="mt-[22px] flex list-none flex-col gap-3.5 p-0">
        {STEPS.map((step, i) => {
          const state = i < current ? "done" : i === current ? "active" : "pending";
          return (
            <li
              key={step.label}
              className={`flex items-start gap-3.5 rounded-[10px] px-3 py-2.5 transition-colors ${
                state === "active" ? "bg-slate-50 dark:bg-[#182234]" : ""
              }`}
            >
              <span
                className={`mt-px inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border-[1.5px] text-[0.78rem] font-bold ${
                  state === "done"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-600 dark:border-emerald-400 dark:bg-emerald-500/12 dark:text-emerald-400"
                    : state === "active"
                      ? "animate-spin border-indigo-600 border-t-transparent text-transparent dark:border-indigo-500 dark:border-t-transparent"
                      : "border-slate-300 bg-white text-slate-500 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-400"
                }`}
                aria-hidden="true"
              >
                {state === "done" ? <CheckIcon size={13} /> : <span>{i + 1}</span>}
              </span>
              <div className="flex flex-col">
                <strong
                  className={`text-[0.93rem] ${
                    state === "done" || state === "active"
                      ? "font-bold text-slate-900 dark:text-slate-100"
                      : "font-semibold text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {step.label}
                </strong>
                <span className="text-[0.8rem] text-slate-500 dark:text-slate-400">
                  {step.detail}
                </span>
              </div>
            </li>
          );
        })}
      </ol>

      <p className="mt-5 text-center text-[0.8rem] text-slate-500 dark:text-slate-400">
        Typically takes 10–30 seconds depending on resume length and model response time.
      </p>
    </section>
  );
}
