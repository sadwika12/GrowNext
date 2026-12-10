// Underlined tab row. options: [{ value, label, count? }]
export default function Tabs({ options, value, onChange }) {
  return (
    <div className="flex gap-6 overflow-x-auto border-b border-slate-200" role="tablist">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-sm font-medium transition ${
              active ? "border-navy-700 text-navy-800" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {option.label}
            {option.count !== undefined && (
              <span className={`ml-2 rounded-full px-1.5 py-0.5 text-xs ${active ? "bg-navy-100 text-navy-800" : "bg-slate-200 text-slate-600"}`}>
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
