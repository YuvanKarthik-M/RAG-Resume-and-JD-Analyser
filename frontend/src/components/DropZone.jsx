import { useRef, useState } from "react";
import { CheckIcon, FilePdfIcon, RefreshIcon, TrashIcon, UploadCloudIcon } from "./Icons";

const MAX_BYTES = 5 * 1024 * 1024;

function formatSize(bytes) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function DropZone({ file, onFile, onError }) {
  const inputRef = useRef(null);
  const [over, setOver] = useState(false);

  function accept(f) {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".pdf")) {
      onError("The resume must be a PDF file (.pdf).");
      return;
    }
    if (f.size > MAX_BYTES) {
      onError("The PDF is larger than 5 MB. Please upload a smaller file.");
      return;
    }
    onError("");
    onFile(f);
  }

  return (
    <div className="flex flex-1 flex-col">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(e) => {
          accept(e.target.files[0]);
          e.target.value = "";
        }}
      />

      {file ? (
        <div
          className={`flex min-h-[230px] flex-1 flex-col justify-between gap-4 rounded-xl border p-[18px] transition-colors ${
            over
              ? "border-indigo-600 bg-indigo-600/10 dark:border-indigo-500 dark:bg-indigo-500/15"
              : "border-slate-200 bg-slate-50 dark:border-gray-800 dark:bg-[#182234]"
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            accept(e.dataTransfer.files[0]);
          }}
        >
          <div className="flex items-start gap-3.5">
            <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[11px] bg-indigo-600/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <FilePdfIcon size={22} />
            </div>
            <div className="min-w-0 flex-1">
              <div
                className="break-words text-[0.95rem] font-bold text-slate-900 dark:text-slate-100"
                title={file.name}
              >
                {file.name}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[0.8rem] text-slate-500 dark:text-slate-400">
                <span className="font-mono">{formatSize(file.size)}</span>
                <span aria-hidden="true">•</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[0.74rem] font-bold text-emerald-600 dark:bg-emerald-500/12 dark:text-emerald-400">
                  <CheckIcon size={12} /> Ready for parsing
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-[7px] text-[0.83rem] font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-gray-800 dark:bg-[#111827] dark:text-slate-300 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              onClick={() => inputRef.current?.click()}
            >
              <RefreshIcon size={14} /> Replace PDF
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-[7px] text-[0.83rem] font-semibold text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-gray-800 dark:bg-[#111827] dark:text-slate-300 dark:hover:border-rose-400/30 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
              onClick={() => onFile(null)}
            >
              <TrashIcon size={14} /> Remove
            </button>
          </div>
          <p className="m-0 text-[0.77rem] text-slate-500 dark:text-slate-400">
            You can also drop a new PDF here to replace it.
          </p>
        </div>
      ) : (
        <div
          className={`group flex min-h-[230px] flex-1 rounded-xl border-2 border-dashed transition-colors ${
            over
              ? "border-indigo-600 bg-indigo-600/10 dark:border-indigo-500 dark:bg-indigo-500/15"
              : "border-slate-300 bg-slate-50 hover:border-indigo-600 hover:bg-indigo-600/10 dark:border-slate-700 dark:bg-[#182234] dark:hover:border-indigo-500 dark:hover:bg-indigo-500/15"
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            accept(e.dataTransfer.files[0]);
          }}
        >
          <button
            type="button"
            className="flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[10px] px-5 py-7 text-center"
            onClick={() => inputRef.current?.click()}
          >
            <span
              className={`mb-1.5 inline-flex h-[52px] w-[52px] items-center justify-center rounded-[14px] border border-slate-200 bg-white text-indigo-600 shadow-xs transition-transform duration-200 group-hover:-translate-y-0.5 dark:border-gray-800 dark:bg-[#111827] dark:text-indigo-400 ${
                over ? "-translate-y-0.5" : ""
              }`}
            >
              <UploadCloudIcon size={24} />
            </span>
            <span className="text-[0.98rem] font-bold text-slate-900 dark:text-slate-100">
              Drop your resume PDF here
            </span>
            <span className="text-[0.88rem] text-slate-500 dark:text-slate-400">
              or{" "}
              <span className="font-semibold text-indigo-600 underline underline-offset-3 dark:text-indigo-400">
                browse files
              </span>{" "}
              from your device
            </span>
            <span className="mt-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-[3px] text-[0.76rem] font-semibold text-slate-500 dark:border-gray-800 dark:bg-[#111827] dark:text-slate-400">
              PDF only · Up to 5 MB
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
