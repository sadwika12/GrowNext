import { useRef } from "react";

const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Tilts toward the pointer in 3D while hovered, and settles back when the pointer leaves.
export default function TiltCard({ max = 7, className = "", children, ...rest }) {
  const ref = useRef(null);
  const frame = useRef(0);

  function handleMove(event) {
    if (prefersReducedMotion()) return;
    const element = ref.current;
    const rect = element.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      element.style.transform = `perspective(800px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg)`;
    });
  }

  function handleLeave() {
    cancelAnimationFrame(frame.current);
    ref.current.style.transform = "";
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`transition-transform duration-200 ease-out will-change-transform ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
