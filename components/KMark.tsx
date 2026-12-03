/* The full K logo: the rounded dark tile with its green frame, the white K and the green slash.
   Size it with className (it is square), e.g. <KMark className="h-10 w-10" />.
   tile = the tile colour, frame = the border colour, accent = the slash colour. framed={false} draws just the K and slash (the K is then coloured by a text class). */
export default function KMark({ className = "", tile = "#1a211d", frame = "#34d399", accent = "#34d399", framed = true }: { className?: string; tile?: string; frame?: string; accent?: string; framed?: boolean }) {
  return framed ? (
    <svg viewBox="0 0 249 249" role="img" aria-label="K" className={className}>
      <rect x="1" y="1" width="247" height="247" rx="56" fill={tile} stroke={frame} strokeWidth="2" />
      <g transform="translate(51 44)">
        <path fill="#fff" d="M48.4 101.1 L57.4 112.8 L99.1 155.5 L141.5 155.5 L72.8 79.4 L65.1 84.4Z M138.9 6.1 L100.1 6.4 L38.8 68.4 L37.6 6.5 L5.2 6.5 L5.5 155.6 L37.9 154.8 L37.6 111.5 L10.4 111.0 L10.5 108.8 L68.1 53.2 L93.8 52.5Z" />
        <path fill={accent} d="M84.4 56.2 L74.2 56.2 L34.4 94.0 L18.5 110.6 L28.6 110.6 L68.5 72.9Z" />
      </g>
    </svg>
  ) : (
    <svg viewBox="0 0 148 162" role="img" aria-label="K" className={className}>
      <path fill="currentColor" d="M48.4 101.1 L57.4 112.8 L99.1 155.5 L141.5 155.5 L72.8 79.4 L65.1 84.4Z M138.9 6.1 L100.1 6.4 L38.8 68.4 L37.6 6.5 L5.2 6.5 L5.5 155.6 L37.9 154.8 L37.6 111.5 L10.4 111.0 L10.5 108.8 L68.1 53.2 L93.8 52.5Z" />
      <path fill={accent} d="M84.4 56.2 L74.2 56.2 L34.4 94.0 L18.5 110.6 L28.6 110.6 L68.5 72.9Z" />
    </svg>
  );
}