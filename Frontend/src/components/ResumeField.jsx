import { ExternalLink, FileText, Link2, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { getErrorMessage } from "../api/client.js";
import { uploadResume } from "../api/uploads.js";
import { Input } from "./ui/Field.jsx";

const MAX_BYTES = 3 * 1024 * 1024;
const TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const isUploaded = (value) => value.startsWith("/api/uploads/");

// A resume is either a file the person uploads or a link they paste. `value` holds whichever one is set.
export default function ResumeField({ value, onChange, error }) {
  const [tab, setTab] = useState(value && !isUploaded(value) ? "link" : "file");
  const [uploading, setUploading] = useState(false);
  const [problem, setProblem] = useState("");
  const [fileName, setFileName] = useState("");
  const inputRef = useRef(null);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = ""; // lets the same file be chosen again later
    if (!file) return;
    setProblem("");
    if (!TYPES.includes(file.type)) return setProblem("Choose a PDF or DOCX file.");
    if (file.size > MAX_BYTES) return setProblem("The file is larger than 3 MB. Choose a smaller one.");
    setUploading(true);
    try {
      const { url } = await uploadResume(file);
      setFileName(file.name);
      onChange(url);
    } catch (err) {
      setProblem(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  const uploaded = value && isUploaded(value);
  const shownError = problem || error;

  return (
    <div>
      <div role="tablist" aria-label="Resume source" className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-sm">
        {[["file", "Upload a file", Upload], ["link", "Paste a link", Link2]].map(([id, label, Icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition ${tab === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      <div className="mt-3">
        {tab === "file" ? (
          uploaded ? (
            <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-navy-100 text-navy-700"><FileText className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1 text-sm">
                <span className="block truncate font-medium text-slate-900">{fileName || "Uploaded resume"}</span>
                <a href={value} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] text-navy-700 hover:underline">Open <ExternalLink className="h-3 w-3" /></a>
              </span>
              <button type="button" onClick={() => { onChange(""); setFileName(""); }} aria-label="Remove resume" className="rounded p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
              className="flex w-full flex-col items-center gap-1 rounded-md border border-dashed border-slate-300 bg-white px-4 py-6 text-center transition hover:border-navy-400 hover:bg-slate-50 disabled:opacity-60">
              <Upload className="h-5 w-5 text-navy-700" />
              <span className="text-sm font-medium text-slate-900">{uploading ? "Uploading..." : "Choose a file"}</span>
              <span className="text-[13px] text-slate-500">PDF or DOCX, up to 3 MB</span>
            </button>
          )
        ) : (
          <Input type="url" value={uploaded ? "" : value} onChange={(event) => onChange(event.target.value)} placeholder="https://" aria-label="Link to your resume" />
        )}
        <input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={handleFile} className="hidden" />
      </div>

      {shownError ? <p className="mt-1.5 text-[13px] text-rose-600">{shownError}</p>
        : <p className="mt-1.5 text-[13px] text-slate-500">Use either a file or a link. A Google Drive, GitHub or portfolio link works.</p>}
    </div>
  );
}