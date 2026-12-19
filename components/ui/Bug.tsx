/**
 * The glitch bug of the easter-egg games: a body, two antennae and legs, twitching as it crawls (bug-wiggle in
 * globals.css). Its head points up.
 */
export default function Bug({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`animate-[bug-wiggle_0.25s_ease-in-out_infinite_alternate] text-[#ff5a5a] drop-shadow-[0_0_8px_#ff5a5a] ${className}`}
    >
      <path d="M8 4l2 3M16 4l-2 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M4 10h4M4 15h4M20 10h-4M20 15h-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="12" cy="13" rx="5" ry="6.5" fill="currentColor" />
      <path d="M12 7v12" stroke="var(--bg)" strokeWidth="1.2" />
    </svg>
  );
}
