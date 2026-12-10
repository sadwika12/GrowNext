import { useEffect, useState } from "react";
import { deadlineInfo } from "../lib/format.js";

const STROKE = { ok: "#223a87", soon: "#d97706", urgent: "#dc2626", expired: "#94a3b8", none: "#94a3b8" };

// A ring that drains as the deadline approaches (full = 30 or more days left).
export default function DeadlineRing({ deadline, size = 44 }) {
  const info = deadlineInfo(deadline);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setReady(true)); // lets the ring animate in from empty
    return () => cancelAnimationFrame(frame);
  }, []);

  const stroke = 5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = info.days === null || info.days < 0 ? 0 : Math.min(info.days, 30) / 30;
  const label = info.days === null ? "–" : info.days < 0 ? "×" : info.days;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title={info.text}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={STROKE[info.tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={ready ? circumference * (1 - progress) : circumference}
          style={{ transition: "stroke-dashoffset 0.9s cubic-bezier(0.2, 0.8, 0.2, 1)" }}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-display text-[15px] font-semibold text-slate-900" style={{ fontSize: size * 0.34 }}>
          {label}
        </span>
        {size >= 56 && info.days !== null && info.days >= 0 && <span className="mt-0.5 text-[10px] text-slate-500">days</span>}
      </span>
    </div>
  );
}
