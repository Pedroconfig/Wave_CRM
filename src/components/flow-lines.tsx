const LINES = [
  { d: "M-20 480L80 380L140 430L220 340L420 460", duration: "7s", opacity: 0.16 },
  { d: "M-20 360L100 260L160 310L260 200L420 340", duration: "9s", opacity: 0.12 },
  { d: "M-20 240L120 140L180 190L280 100L420 220", duration: "6s", opacity: 0.18 },
  { d: "M-20 120L90 40L150 90L250 -20L420 100", duration: "11s", opacity: 0.1 },
  { d: "M-20 560L110 480L170 520L260 420L420 540", duration: "8s", opacity: 0.14 },
];

/**
 * Animated geometric backdrop for the auth brand panel — dashed strokes in
 * the WaveMark's angular idiom, reading as light flowing along the lines.
 * Pure CSS keyframes (see `.flow-line` in globals.css); no motion library.
 */
export function FlowLines({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={className}
      viewBox="0 0 400 600"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {LINES.map((line, i) => (
        <path
          key={i}
          d={line.d}
          className="flow-line"
          style={{ animationDuration: line.duration }}
          stroke="var(--sidebar-primary)"
          strokeOpacity={line.opacity}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="8 16"
          fill="none"
        />
      ))}
    </svg>
  );
}
