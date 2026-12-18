import { useMemo, useState } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  EditIcon,
  LightbulbIcon,
  MissingIcon,
  PartialIcon,
  PrinterIcon,
  RefreshIcon,
  SearchIcon,
} from "./Icons";

const ORDER = { missing: 0, partial: 1, matched: 2 };
const LABEL = { matched: "Matched", partial: "Partial", missing: "Missing" };

const TAG_CLASSES = {
  matched: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/12 dark:text-emerald-400",
  partial: "bg-amber-50 text-amber-600 dark:bg-amber-500/12 dark:text-amber-400",
  missing: "bg-rose-50 text-rose-600 dark:bg-rose-500/13 dark:text-rose-400",
};

const RING_STROKE = {
  matched: "stroke-emerald-600 dark:stroke-emerald-400",
  partial: "stroke-amber-600 dark:stroke-amber-400",
  missing: "stroke-rose-600 dark:stroke-rose-400",
};

const SEG_BG = {
  matched: "bg-emerald-600 dark:bg-emerald-400",
  partial: "bg-amber-600 dark:bg-amber-400",
  missing: "bg-rose-600 dark:bg-rose-400",
};

const CARD_BORDER = {
  matched: "border-l-emerald-600 dark:border-l-emerald-400",
  partial: "border-l-amber-600 dark:border-l-amber-400",
  missing: "border-l-rose-600 dark:border-l-rose-400",
};

function StatusIcon({ status }) {
  if (status === "matched") return <CheckIcon size={13} />;
  if (status === "partial") return <PartialIcon size={13} />;
  return <MissingIcon size={13} />;
}

function getVerdict(score) {
  if (score >= 75) {
    return {
      title: "Strong match",
      tone: "matched",
      summary: "Your resume covers most of the core qualifications requested in this role.",
    };
  }
  if (score >= 50) {
    return {
      title: "Moderate match",
      tone: "partial",
      summary: "You have a solid foundation, with a few targeted gaps worth addressing before applying.",
    };
  }
  return {
    title: "Needs tailoring",
    tone: "missing",
    summary: "Several key requirements are missing or under-emphasized in your current resume.",
  };
}

function reportText(result) {
  const line = (title, items) => (items.length ? `${title} (${items.length}): ${items.join(", ")}\n` : "");
  const tips = result.details
    .filter((d) => d.status !== "matched" && d.suggestion)
    .map((d) => `- [${LABEL[d.status]}] ${d.requirement}: ${d.suggestion}`)
    .join("\n");

  return [
    `Resume Match Score: ${result.score}% (${getVerdict(result.score).title})`,
    line("Matched", result.matched).trim(),
    line("Partial", result.partial).trim(),
    line("Missing", result.missing).trim(),
    tips ? `\nRecommended improvements:\n${tips}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function ScoreRing({ score, tone }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative h-[136px] w-[136px]">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle
          className="fill-none stroke-slate-100 stroke-[11] dark:stroke-[#182234]"
          cx="64"
          cy="64"
          r={radius}
        />
        <circle
          className={`fill-none stroke-[11] transition-[stroke-dashoffset] duration-900 ease-out motion-reduce:transition-none ${RING_STROKE[tone]}`}
          cx="64"
          cy="64"
          r={radius}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex items-baseline justify-center pt-[46px]">
        <span className="font-mono text-[2.3rem] leading-none font-bold tracking-[-0.04em] text-slate-900 dark:text-slate-100">
          {clamped}
        </span>
        <span className="ml-0.5 text-base font-bold text-slate-500 dark:text-slate-400">%</span>
      </div>
    </div>
  );
}

export default function ResultsView({ result, fileName, onEdit, onReset }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [copied, setCopied] = useState(false);
  const [flashId, setFlashId] = useState(null);
  const [openEvidence, setOpenEvidence] = useState(() => new Set());

  const sorted = useMemo(
    () =>
      [...result.details]
        .sort((a, b) => ORDER[a.status] - ORDER[b.status])
        .map((d, idx) => ({ d, id: idx })),
    [result.details]
  );

  const counts = {
    all: sorted.length,
    missing: result.missing.length,
    partial: result.partial.length,
    matched: result.matched.length,
  };

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sorted.filter(({ d }) => {
      if (filter !== "all" && d.status !== filter) return false;
      if (!q) return true;
      return (
        d.requirement.toLowerCase().includes(q) ||
        (d.reason && d.reason.toLowerCase().includes(q)) ||
        (d.suggestion && d.suggestion.toLowerCase().includes(q))
      );
    });
  }, [sorted, filter, search]);

  const priorities = useMemo(
    () => sorted.filter(({ d }) => d.status !== "matched" && d.suggestion).slice(0, 3),
    [sorted]
  );

  const withEvidenceIds = useMemo(
    () => sorted.filter(({ d }) => d.evidence?.length > 0).map(({ id }) => id),
    [sorted]
  );

  const allEvidenceOpen =
    withEvidenceIds.length > 0 && withEvidenceIds.every((id) => openEvidence.has(id));

  const verdict = getVerdict(result.score);

  function jumpToRequirement(id) {
    setFilter("all");
    setSearch("");
    setFlashId(id);
    setTimeout(() => {
      document.getElementById(`req-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 30);
    setTimeout(() => {
      setFlashId((prev) => (prev === id ? null : prev));
    }, 1500);
  }

  function toggleEvidence(id) {
    setOpenEvidence((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllEvidence() {
    if (allEvidenceOpen) {
      setOpenEvidence(new Set());
    } else {
      setOpenEvidence(new Set(withEvidenceIds));
    }
  }

  async function copyReport() {
    try {
      await navigator.clipboard.writeText(reportText(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  }

  const ghostBtn =
    "inline-flex items-center gap-[7px] rounded-[10px] border border-slate-200 bg-white px-[13px] py-2 text-[0.84rem] font-semibold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-gray-800 dark:bg-[#111827] dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100";

  return (
    <section className="flex flex-col gap-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 text-[0.85rem] text-slate-500 dark:text-slate-400">
          <span className="h-2 w-2 rounded-full bg-indigo-600 dark:bg-indigo-500" aria-hidden="true" />
          <span>
            Report for{" "}
            <strong className="text-slate-900 dark:text-slate-100">
              {fileName || "Uploaded resume"}
            </strong>
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={ghostBtn} onClick={copyReport}>
            {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
            {copied ? "Copied summary" : "Copy summary"}
          </button>
          <button type="button" className={ghostBtn} onClick={() => window.print()}>
            <PrinterIcon size={15} /> Print / PDF
          </button>
          <button type="button" className={ghostBtn} onClick={onEdit}>
            <EditIcon size={15} /> Edit inputs
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-[7px] rounded-[10px] border border-indigo-600/35 bg-white px-[13px] py-2 text-[0.84rem] font-semibold text-indigo-600 shadow-2xs transition-colors hover:bg-indigo-600/10 dark:border-indigo-500/35 dark:bg-[#111827] dark:text-indigo-400 dark:hover:bg-indigo-500/15"
            onClick={onReset}
          >
            <RefreshIcon size={15} /> New analysis
          </button>
        </div>
      </div>

      <div className="print-avoid-break grid grid-cols-[auto_1fr] items-center gap-8 rounded-[18px] border border-slate-200 bg-white p-7 shadow-[0_8px_24px_-4px_rgba(15,23,42,0.07),0_2px_6px_-1px_rgba(15,23,42,0.04)] max-[700px]:grid-cols-1 max-[700px]:gap-5 max-[700px]:p-[22px] dark:border-gray-800 dark:bg-[#111827] dark:shadow-[0_10px_28px_-4px_rgba(0,0,0,0.4),0_2px_8px_-1px_rgba(0,0,0,0.25)]">
        <div className="flex justify-center">
          <ScoreRing score={result.score} tone={verdict.tone} />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`rounded-full px-3 py-1 text-[0.85rem] font-bold ${TAG_CLASSES[verdict.tone]}`}
            >
              {verdict.title}
            </span>
            <span className="text-[0.86rem] font-medium text-slate-500 dark:text-slate-400">
              {counts.matched} of {counts.all} fully matched
              {counts.partial > 0 ? ` · ${counts.partial} partial` : ""}
            </span>
          </div>

          <p className="mt-2.5 mb-4 text-[0.96rem] text-slate-700 dark:text-slate-300">
            {verdict.summary}
          </p>

          <div className="mb-[18px] flex flex-wrap gap-2">
            <button
              type="button"
              className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[0.82rem] font-semibold text-emerald-600 transition-transform hover:-translate-y-px dark:border-emerald-400/30 dark:bg-emerald-500/12 dark:text-emerald-400 ${
                filter === "matched" ? "ring-2 ring-slate-900 dark:ring-slate-100" : ""
              }`}
              onClick={() => setFilter(filter === "matched" ? "all" : "matched")}
            >
              <CheckIcon size={13} />
              <strong className="font-mono">{counts.matched}</strong> Matched
            </button>
            <button
              type="button"
              className={`inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[0.82rem] font-semibold text-amber-600 transition-transform hover:-translate-y-px dark:border-amber-400/30 dark:bg-amber-500/12 dark:text-amber-400 ${
                filter === "partial" ? "ring-2 ring-slate-900 dark:ring-slate-100" : ""
              }`}
              onClick={() => setFilter(filter === "partial" ? "all" : "partial")}
            >
              <PartialIcon size={13} />
              <strong className="font-mono">{counts.partial}</strong> Partial
            </button>
            <button
              type="button"
              className={`inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[0.82rem] font-semibold text-rose-600 transition-transform hover:-translate-y-px dark:border-rose-400/30 dark:bg-rose-500/13 dark:text-rose-400 ${
                filter === "missing" ? "ring-2 ring-slate-900 dark:ring-slate-100" : ""
              }`}
              onClick={() => setFilter(filter === "missing" ? "all" : "missing")}
            >
              <MissingIcon size={13} />
              <strong className="font-mono">{counts.missing}</strong> Missing
            </button>
          </div>

          <div>
            <div className="mb-1.5 flex items-baseline justify-between text-[0.77rem] text-slate-500 dark:text-slate-400">
              <span>Requirement coverage map</span>
              <span className="opacity-85">Click any block to inspect</span>
            </div>
            <div className="flex gap-1" role="list" aria-label="One segment per requirement">
              {sorted.map(({ d, id }, orderIdx) => (
                <button
                  key={id}
                  type="button"
                  role="listitem"
                  className={`animate-seg h-[22px] min-w-[8px] flex-1 rounded-[5px] border-none transition-[transform,filter] duration-150 hover:scale-y-[1.18] hover:brightness-110 ${SEG_BG[d.status]}`}
                  style={{ animationDelay: `${orderIdx * 45}ms` }}
                  title={`${d.requirement} (${LABEL[d.status]})`}
                  aria-label={`${d.requirement}: ${LABEL[d.status]}`}
                  onClick={() => jumpToRequirement(id)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {priorities.length > 0 && (
        <section
          className="print-avoid-break rounded-2xl border border-slate-200 border-l-4 border-l-rose-600 bg-white px-6 py-[22px] shadow-xs dark:border-gray-800 dark:border-l-rose-400 dark:bg-[#111827]"
          aria-labelledby="priorities-heading"
        >
          <div className="mb-4 flex items-start gap-3">
            <span className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-rose-50 text-rose-600 dark:bg-rose-500/13 dark:text-rose-400">
              <LightbulbIcon size={17} />
            </span>
            <div>
              <h2
                id="priorities-heading"
                className="m-0 text-[1.04rem] font-bold text-slate-900 dark:text-slate-100"
              >
                Top priorities to strengthen your match
              </h2>
              <p className="mt-0.5 text-[0.84rem] text-slate-500 dark:text-slate-400">
                Addressing these highest-impact gaps can quickly improve your alignment.
              </p>
            </div>
          </div>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">
            {priorities.map(({ d, id }, index) => (
              <li
                key={id}
                className="flex items-start gap-3.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-gray-800 dark:bg-[#182234]"
              >
                <span className="pt-0.5 font-mono text-[0.78rem] font-bold text-slate-500 dark:text-slate-400">
                  0{index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <strong className="text-slate-900 dark:text-slate-100">{d.requirement}</strong>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-[3px] text-[0.77rem] font-bold whitespace-nowrap ${TAG_CLASSES[d.status]}`}
                    >
                      <StatusIcon status={d.status} /> {LABEL[d.status]}
                    </span>
                  </div>
                  <p className="m-0 text-[0.88rem] text-slate-700 dark:text-slate-300">
                    {d.suggestion}
                  </p>
                </div>
                <button
                  type="button"
                  className="no-print shrink-0 self-center rounded-lg border border-slate-200 bg-white px-[11px] py-[5px] text-[0.78rem] font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-gray-800 dark:bg-[#111827] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  onClick={() => jumpToRequirement(id)}
                >
                  Inspect
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3.5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-gray-800 dark:bg-[#111827]"
            role="tablist"
            aria-label="Filter requirements"
          >
            {["all", "missing", "partial", "matched"].map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                className={`inline-flex items-center gap-[7px] rounded-lg border-none px-3 py-1.5 text-[0.84rem] font-semibold transition-colors ${
                  filter === f
                    ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-[#111827]"
                    : "bg-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                }`}
                onClick={() => setFilter(f)}
              >
                <span>{f === "all" ? "All" : LABEL[f]}</span>
                <span className="font-mono text-[0.75rem] opacity-85">{counts[f]}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-[10px] border border-slate-200 bg-white px-3 py-1.5 text-slate-500 focus-within:border-indigo-600 focus-within:ring-3 focus-within:ring-indigo-600/10 dark:border-gray-800 dark:bg-[#111827] dark:text-slate-400 dark:focus-within:border-indigo-500 dark:focus-within:ring-indigo-500/15">
              <SearchIcon size={14} />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search requirements..."
                aria-label="Search requirements"
                className="w-[185px] border-none bg-transparent text-[0.84rem] text-slate-900 focus:outline-none dark:text-slate-100"
              />
            </div>

            {withEvidenceIds.length > 0 && (
              <button
                type="button"
                className="inline-flex items-center gap-[7px] rounded-[10px] border border-slate-200 bg-white px-[11px] py-1.5 text-[0.8rem] font-semibold text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-gray-800 dark:bg-[#111827] dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                onClick={toggleAllEvidence}
              >
                {allEvidenceOpen ? "Collapse evidence" : "Expand all evidence"}
              </button>
            )}
          </div>
        </div>

        {shown.length === 0 ? (
          <div className="rounded-[14px] border border-dashed border-slate-300 bg-white p-7 text-center text-slate-500 dark:border-slate-700 dark:bg-[#111827] dark:text-slate-400">
            <p className="mb-3">
              No requirements match the current filter{search ? ` for "${search}"` : ""}.
            </p>
            <button
              type="button"
              className={ghostBtn}
              onClick={() => {
                setFilter("all");
                setSearch("");
              }}
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {shown.map(({ d, id }) => {
              const hasEvidence = d.evidence && d.evidence.length > 0;
              const isOpen = openEvidence.has(id);

              return (
                <article
                  key={id}
                  id={`req-${id}`}
                  className={`print-avoid-break rounded-[14px] border border-slate-200 border-l-4 bg-white px-5 py-[18px] shadow-2xs transition-shadow dark:border-gray-800 dark:bg-[#111827] ${
                    CARD_BORDER[d.status]
                  } ${
                    flashId === id
                      ? "ring-3 ring-indigo-600/15 shadow-md dark:ring-indigo-500/20"
                      : ""
                  }`}
                >
                  <header className="flex items-start justify-between gap-3">
                    <h3 className="m-0 text-[1.02rem] font-bold text-slate-900 dark:text-slate-100">
                      {d.requirement}
                    </h3>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-[3px] text-[0.77rem] font-bold whitespace-nowrap ${TAG_CLASSES[d.status]}`}
                    >
                      <StatusIcon status={d.status} /> {LABEL[d.status]}
                    </span>
                  </header>

                  <p className="mt-2 text-[0.93rem] text-slate-700 dark:text-slate-300">
                    {d.reason}
                  </p>

                  {d.suggestion && d.status !== "matched" && (
                    <div className="mt-3 flex items-start gap-2 rounded-[10px] border border-slate-200 bg-slate-50 px-[13px] py-2.5 text-[0.87rem] text-slate-700 dark:border-gray-800 dark:bg-[#182234] dark:text-slate-300">
                      <span className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true">
                        <LightbulbIcon size={15} />
                      </span>
                      <div>
                        <strong>Suggested improvement:</strong> {d.suggestion}
                      </div>
                    </div>
                  )}

                  {hasEvidence && (
                    <div className="mt-3 border-t border-slate-200 pt-2.5 dark:border-gray-800">
                      <button
                        type="button"
                        className="flex w-full items-center justify-between border-none bg-transparent py-0.5 text-[0.82rem] font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                        aria-expanded={isOpen}
                        onClick={() => toggleEvidence(id)}
                      >
                        <span>
                          Resume evidence retrieved ({d.evidence.length}{" "}
                          {d.evidence.length === 1 ? "chunk" : "chunks"})
                        </span>
                        <span
                          className={`inline-flex transition-transform duration-200 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        >
                          <ChevronDownIcon size={15} />
                        </span>
                      </button>

                      {isOpen && (
                        <div className="mt-2.5 flex flex-col gap-2">
                          {d.evidence.map((chunk, idx) => (
                            <blockquote
                              key={idx}
                              className="m-0 flex items-start gap-2.5 rounded-[9px] border-l-3 border-l-indigo-600 bg-slate-50 px-3 py-2.5 text-[0.84rem] text-slate-700 dark:border-l-indigo-500 dark:bg-[#182234] dark:text-slate-300"
                            >
                              <span className="shrink-0 pt-px font-mono text-[0.75rem] font-semibold text-indigo-600 dark:text-indigo-400">
                                #{idx + 1}
                              </span>
                              <span>{chunk}</span>
                            </blockquote>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </section>
  );
}
