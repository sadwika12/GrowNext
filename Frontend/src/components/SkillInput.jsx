import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { searchSkills } from "../api/profile.js";
import { useDebounce } from "../hooks/useDebounce.js";
import { inputClass } from "./ui/Field.jsx";

// Chips plus a text box. Enter or comma adds a skill; suggestions come from skills already in the database.
export default function SkillInput({ value, onChange, max = 15, placeholder = "Type a skill and press Enter" }) {
  const [text, setText] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const query = useDebounce(text.trim(), 250);

  useEffect(() => {
    if (!query) {
      setSuggestions([]);
      return undefined;
    }
    let ignore = false;
    searchSkills(query)
      .then((rows) => !ignore && setSuggestions(rows.map((row) => row.name).filter((name) => !value.includes(name)).slice(0, 6)))
      .catch(() => !ignore && setSuggestions([]));
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function add(raw) {
    const name = raw.trim().toLowerCase();
    if (!name || value.includes(name) || value.length >= max) return;
    onChange([...value, name]);
    setText("");
    setSuggestions([]);
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(text);
    } else if (event.key === "Backspace" && !text && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div>
      {value.length > 0 && (
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {value.map((skill) => (
            <span key={skill} className="inline-flex items-center gap-1 rounded bg-navy-50 py-1 pl-2.5 pr-1 text-[13px] font-medium text-navy-800 ring-1 ring-inset ring-navy-200">
              {skill}
              <button type="button" onClick={() => onChange(value.filter((item) => item !== skill))} className="rounded p-0.5 text-navy-500 hover:bg-navy-100 hover:text-navy-900" aria-label={`Remove ${skill}`}>
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={value.length >= max ? `Up to ${max} skills` : placeholder}
        disabled={value.length >= max}
        className={inputClass}
      />
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          Suggestions:
          {suggestions.map((name) => (
            <button key={name} type="button" onClick={() => add(name)} className="rounded border border-slate-300 bg-white px-2 py-0.5 text-slate-700 hover:border-navy-400 hover:text-navy-800">
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
