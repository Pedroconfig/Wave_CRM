/**
 * Wave CRM's logomark — a single geometric stroke that reads as both an
 * abstracted "M" (Maré) and an ascending flow/wave, echoing the pipeline
 * "depth" signature (stageAccent) rather than a literal ocean-wave glyph.
 */
export function WaveMark({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M18 62L38 30L50 48L62 22L82 46"
        stroke="currentColor"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
