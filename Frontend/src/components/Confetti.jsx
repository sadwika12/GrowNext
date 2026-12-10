const COLORS = ["#ffe14d", "#223a87", "#10b981", "#f97316", "#f43f5e", "#8aa5df"];

// A short burst of paper confetti from the top centre. Mount it when something good happens;
// the parent unmounts it after ~1.8s.
export default function Confetti() {
  const pieces = Array.from({ length: 36 }, (_, index) => {
    const angle = (index / 36) * Math.PI * 2 + Math.random() * 0.4;
    const distance = 160 + Math.random() * 220;
    return {
      key: index,
      style: {
        background: COLORS[index % COLORS.length],
        "--x": `${Math.cos(angle) * distance}px`,
        "--y": `${Math.sin(angle) * distance + 140}px`,
        "--r": `${Math.random() * 720 - 360}deg`,
        animation: `confetti ${1.1 + Math.random() * 0.6}s cubic-bezier(0.2, 0.7, 0.3, 1) forwards`,
      },
    };
  });

  return (
    <div className="pointer-events-none fixed left-1/2 top-24 z-[65]" aria-hidden="true">
      {pieces.map((piece) => (
        <span key={piece.key} className="absolute block h-2.5 w-1.5 rounded-[1px]" style={piece.style} />
      ))}
    </div>
  );
}
