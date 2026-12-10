import { Bookmark } from "lucide-react";
import { useMemo, useRef } from "react";
import DeadlineRing from "./DeadlineRing.jsx";
import OpportunityCard from "./OpportunityCard.jsx";

const inDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString();

// Made-up sample listings, only used to illustrate the product on the public pages.
function buildSamples() {
  return [
    { id: "s1", type: "RESEARCH", title: "Summer research internship, agricultural ML", organization: "Example Research Lab", skills: ["python", "data analysis"], location: "Hyderabad", isRemote: false, deadline: inDays(28), matchPercent: 50 },
    { id: "s2", type: "HACKATHON", title: "Campus AI hackathon", organization: "Sample Student Club", skills: ["python", "machine learning"], location: "Online", isRemote: true, deadline: inDays(5) },
    { id: "s3", type: "INTERNSHIP", title: "Frontend engineering intern", organization: "Example Corp", skills: ["react", "tailwind", "javascript"], location: "Bengaluru", isRemote: false, deadline: inDays(12), matchPercent: 100 },
  ];
}

const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// The landing page's one big moment: index cards stacked in real 3D perspective.
// They deal in once on load, then lean toward the mouse. All pointer movement is written straight
// to CSS variables so React does not re-render on every mouse move.
export default function HeroScene({ compact = false }) {
  const stage = useRef(null);
  const frame = useRef(0);
  const samples = useMemo(buildSamples, []);

  function handleMove(event) {
    if (reduceMotion()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      stage.current?.style.setProperty("--ry", `${-20 + x * 16}deg`);
      stage.current?.style.setProperty("--rx", `${10 - y * 12}deg`);
    });
  }

  function handleLeave() {
    cancelAnimationFrame(frame.current);
    stage.current?.style.setProperty("--ry", "-20deg");
    stage.current?.style.setProperty("--rx", "10deg");
  }

  // [left, top, z, delay]
  const layout = [
    [170, 0, 0, 0],
    [85, 175, 70, 0.18],
    [0, 350, 140, 0.36],
  ];

  return (
    <div className={compact ? "h-[400px]" : "h-[580px]"}>
      <div
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        className={`relative mx-auto h-[560px] w-[480px] max-w-full origin-top ${compact ? "scale-[0.72]" : ""}`}
        style={{ perspective: "1500px" }}
      >
        <div
          ref={stage}
          className="relative h-full w-full transition-transform duration-300 ease-out"
          style={{ transformStyle: "preserve-3d", transform: "rotateX(var(--rx, 10deg)) rotateY(var(--ry, -20deg))" }}
        >
          {samples.map((item, index) => {
            const [left, top, z, delay] = layout[index];
            return (
              <div key={item.id} className="absolute w-[290px]" style={{ left, top, transform: `translateZ(${z}px)` }}>
                <div className="animate-deal" style={{ animationDelay: `${delay}s` }}>
                  <div className="animate-float" style={{ animationDelay: `${index * 1.3}s` }}>
                    <OpportunityCard item={item} preview />
                  </div>
                </div>
              </div>
            );
          })}

          {/* Two small pieces floating well in front of the cards, to make the depth obvious. */}
          <div className="absolute" style={{ left: 330, top: 420, transform: "translateZ(190px)" }}>
            <div className="animate-deal" style={{ animationDelay: "0.6s" }}>
              <div className="animate-float flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-800 shadow-xl" style={{ animationDelay: "0.5s" }}>
                <Bookmark className="h-4 w-4 fill-navy-700 text-navy-700" />
                Saved to your list
              </div>
            </div>
          </div>
          <div className="absolute" style={{ left: 2, top: 96, transform: "translateZ(170px)" }}>
            <div className="animate-deal" style={{ animationDelay: "0.72s" }}>
              <div className="animate-float flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5 pr-4 shadow-xl" style={{ animationDelay: "1.8s" }}>
                <DeadlineRing deadline={samples[1].deadline} size={48} />
                <div className="text-[13px] leading-tight">
                  <p className="font-semibold text-slate-900">Closing soon</p>
                  <p className="text-slate-500">Campus AI hackathon</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
